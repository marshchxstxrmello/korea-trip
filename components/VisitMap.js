'use client';

import { useEffect, useRef, useState } from 'react';
import { SEOUL_BOUNDS, SEOUL_CENTER } from '@/lib/geocode';

export const CATEGORY_COLOUR = { Food: '#f28b82', Cafe: '#81c995', Shopping: '#c58af9' };
const DEFAULT_EMOJI = { Food: '🍽️', Cafe: '☕', Shopping: '🛍️' };

// OpenFreeMap: free vector map tiles, no API key, no sign-up.
const STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';
const STYLE_FALLBACK = 'https://tiles.openfreemap.org/styles/positron';

// SEOUL_BOUNDS / SEOUL_CENTER are [lat, lng]; MapLibre wants [lng, lat].
const BOUNDS = [
  [SEOUL_BOUNDS[0][1], SEOUL_BOUNDS[0][0]],
  [SEOUL_BOUNDS[1][1], SEOUL_BOUNDS[1][0]],
];
const CENTER = [SEOUL_CENTER[1], SEOUL_CENTER[0]];

// Repaint the free dark map in the Google Maps dark-mode colours.
const PALETTE = {
  land: '#1a2636',
  water: '#0c1e28',
  park: '#143d41',
  building: '#22324a',
  roadMajor: '#4a6a96',
  roadMinor: '#2c3e57',
  label: '#bdc1c6',
  halo: '#1a2636',
};

function paintGoogleDark(map) {
  const set = (id, prop, value) => {
    try {
      map.setPaintProperty(id, prop, value);
    } catch (e) {
      /* this layer doesn't have that property */
    }
  };
  (map.getStyle()?.layers || []).forEach((layer) => {
    const id = layer.id.toLowerCase();
    if (layer.type === 'background') set(layer.id, 'background-color', PALETTE.land);
    else if (layer.type === 'fill') {
      if (/water|ocean|river|lake/.test(id)) set(layer.id, 'fill-color', PALETTE.water);
      else if (/park|wood|forest|grass|green|cemetery|pitch|golf/.test(id)) set(layer.id, 'fill-color', PALETTE.park);
      else if (/building/.test(id)) set(layer.id, 'fill-color', PALETTE.building);
      else if (/landuse|landcover|residential|land/.test(id)) set(layer.id, 'fill-color', PALETTE.land);
    } else if (layer.type === 'fill-extrusion') set(layer.id, 'fill-extrusion-color', PALETTE.building);
    else if (layer.type === 'line') {
      if (/water|river|stream|canal/.test(id)) set(layer.id, 'line-color', PALETTE.water);
      else if (/motorway|trunk|primary|major/.test(id)) set(layer.id, 'line-color', PALETTE.roadMajor);
      else if (/road|street|highway|secondary|tertiary|minor|service|path|bridge|tunnel/.test(id)) set(layer.id, 'line-color', PALETTE.roadMinor);
    } else if (layer.type === 'symbol') {
      set(layer.id, 'text-color', /water/.test(id) ? '#5f86b8' : PALETTE.label);
      set(layer.id, 'text-halo-color', PALETTE.halo);
    }
  });
}

/**
 * Dark map of Seoul only (panning is locked to the city).
 * Each visit with coordinates is a pin; clicking a pin selects it.
 * When `placingId` is set, the next click on the map places that visit's pin there.
 */
export default function VisitMap({ visits, selectedId, onSelect, placingId, onPlace, onLocate, resizeKey }) {
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const libRef = useRef(null);
  const markersRef = useRef([]);
  const latest = useRef({});
  const [ready, setReady] = useState(false);

  latest.current = { onSelect, onPlace, placingId, onLocate };

  // Create the map once (MapLibre only works in the browser, so it's loaded here).
  useEffect(() => {
    let cancelled = false;
    import('maplibre-gl').then((mod) => {
      if (cancelled || mapRef.current || !boxRef.current) return;
      const maplibregl = mod.default || mod;
      libRef.current = maplibregl;
      const map = new maplibregl.Map({
        container: boxRef.current,
        style: STYLE_DARK,
        center: CENTER,
        zoom: 12.5,
        minZoom: 10.5,
        maxZoom: 18,
        maxBounds: BOUNDS,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: { compact: true },
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

      // "My location": blue dot + accuracy circle. Only ever shown to this user, never saved.
      const geo = new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showAccuracyCircle: true,
        fitBoundsOptions: { maxZoom: 15 },
      });
      map.addControl(geo, 'bottom-right');
      geo.on('geolocate', (pos) => {
        const cb = latest.current.onLocate;
        if (cb) cb({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      });
      geo.on('error', () => {
        const cb = latest.current.onLocate;
        if (cb) cb(null);
      });

      map.on('style.load', () => paintGoogleDark(map));

      // If the dark style ever fails to load, fall back to the light one.
      let fellBack = false;
      map.on('error', (e) => {
        if (!fellBack && !map.isStyleLoaded() && String(e?.error?.message || '').match(/style|fetch|404/i)) {
          fellBack = true;
          map.setStyle(STYLE_FALLBACK);
        }
      });

      map.on('click', (e) => {
        const { placingId: target, onPlace: place, onSelect: select } = latest.current;
        if (target) place(target, e.lngLat.lat, e.lngLat.lng);
        else select(null);
      });
      mapRef.current = map;
      setReady(true);
    });
    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Redraw pins whenever the list or the selection changes.
  useEffect(() => {
    if (!ready) return;
    const maplibregl = libRef.current;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = visits
      .filter((v) => v.lat != null && v.lng != null)
      .map((v) => {
        const el = document.createElement('div');
        el.className = `pin${v.id === selectedId ? ' sel' : ''}`;
        el.style.setProperty('--pin', CATEGORY_COLOUR[v.category] || '#cccccc');
        const emoji = document.createElement('span');
        emoji.textContent = v.emoji || DEFAULT_EMOJI[v.category] || '📍';
        const label = document.createElement('span');
        label.className = 'pin-label';
        label.textContent = v.name;
        el.append(emoji, label);
        el.addEventListener('click', (ev) => {
          ev.stopPropagation(); // don't also count as a click on the map
          const { placingId: target, onSelect: select } = latest.current;
          if (!target) select(v.id);
        });
        return new maplibregl.Marker({ element: el }).setLngLat([v.lng, v.lat]).addTo(mapRef.current);
      });
  }, [ready, visits, selectedId]);

  // Fly to the selected pin.
  useEffect(() => {
    if (!ready || selectedId == null) return;
    const v = visits.find((x) => x.id === selectedId);
    if (v && v.lat != null && v.lng != null) {
      mapRef.current.flyTo({ center: [v.lng, v.lat], zoom: Math.max(mapRef.current.getZoom(), 15), duration: 600 });
    }
    // only when the selection changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, selectedId]);

  // Keep the map sized right when the sidebar opens or closes.
  useEffect(() => {
    if (!ready) return undefined;
    const t = setTimeout(() => mapRef.current && mapRef.current.resize(), 260);
    return () => clearTimeout(t);
  }, [ready, resizeKey]);

  return <div ref={boxRef} className={`map ${placingId ? 'placing' : ''}`} />;
}
