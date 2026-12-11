'use client';

import { useEffect, useRef, useState } from 'react';
import { SEOUL_BOUNDS, SEOUL_CENTER } from '@/lib/geocode';

export const CATEGORY_COLOUR = { Food: '#e9b85c', Cafe: '#5cc8b8', Shopping: '#b48cf0' };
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

/**
 * Dark map of Seoul only (panning is locked to the city).
 * Each visit with coordinates is a pin; clicking a pin selects it.
 * When `placingId` is set, the next click on the map places that visit's pin there.
 */
export default function VisitMap({ visits, selectedId, onSelect, placingId, onPlace, resizeKey }) {
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const libRef = useRef(null);
  const markersRef = useRef([]);
  const latest = useRef({});
  const [ready, setReady] = useState(false);

  latest.current = { onSelect, onPlace, placingId };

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
