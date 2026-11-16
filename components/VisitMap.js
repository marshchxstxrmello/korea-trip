'use client';

import { useEffect, useRef, useState } from 'react';
import { SEOUL_BOUNDS, SEOUL_CENTER, escapeHtml } from '@/lib/geocode';

export const CATEGORY_COLOUR = { Food: '#e9b85c', Cafe: '#5cc8b8', Shopping: '#b48cf0' };
const DEFAULT_EMOJI = { Food: '🍽️', Cafe: '☕', Shopping: '🛍️' };

/**
 * Dark map of Seoul only (panning is locked to the city).
 * Each visit with coordinates is a pin; clicking a pin selects it.
 * When `placingId` is set, the next click on the map places that visit's pin there.
 */
export default function VisitMap({ visits, selectedId, onSelect, placingId, onPlace, resizeKey }) {
  const boxRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const leafletRef = useRef(null);
  const latest = useRef({});
  const [ready, setReady] = useState(false);

  latest.current = { onSelect, onPlace, placingId };

  // Create the map once (Leaflet only works in the browser, so it's loaded here).
  useEffect(() => {
    let cancelled = false;
    import('leaflet').then((mod) => {
      if (cancelled || mapRef.current || !boxRef.current) return;
      const L = mod.default || mod;
      leafletRef.current = L;
      const map = L.map(boxRef.current, {
        center: SEOUL_CENTER,
        zoom: 13,
        minZoom: 11,
        maxZoom: 18,
        maxBounds: SEOUL_BOUNDS,
        maxBoundsViscosity: 1.0,
        zoomControl: false,
      });
      L.control.zoom({ position: 'bottomright' }).addTo(map);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      map.on('click', (e) => {
        const { placingId: target, onPlace: place, onSelect: select } = latest.current;
        if (target) place(target, e.latlng.lat, e.latlng.lng);
        else select(null);
      });
      mapRef.current = map;
      setReady(true);
    });
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Redraw pins whenever the list or the selection changes.
  useEffect(() => {
    if (!ready) return;
    const L = leafletRef.current;
    const layer = layerRef.current;
    layer.clearLayers();
    visits
      .filter((v) => v.lat != null && v.lng != null)
      .forEach((v) => {
        const colour = CATEGORY_COLOUR[v.category] || '#cccccc';
        const icon = L.divIcon({
          className: 'pin-wrap',
          html: `<div class="pin${v.id === selectedId ? ' sel' : ''}" style="--pin:${colour}"><span>${escapeHtml(
            v.emoji || DEFAULT_EMOJI[v.category] || '📍'
          )}</span></div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });
        const marker = L.marker([v.lat, v.lng], { icon, riseOnHover: true, zIndexOffset: v.id === selectedId ? 1000 : 0 });
        marker.bindTooltip(escapeHtml(v.name), { direction: 'top', offset: [0, -18], className: 'pin-tip' });
        marker.on('click', () => latest.current.onSelect(v.id));
        marker.addTo(layer);
      });
  }, [ready, visits, selectedId]);

  // Fly to the selected pin.
  useEffect(() => {
    if (!ready || selectedId == null) return;
    const v = visits.find((x) => x.id === selectedId);
    if (v && v.lat != null && v.lng != null) {
      mapRef.current.flyTo([v.lat, v.lng], Math.max(mapRef.current.getZoom(), 15), { duration: 0.6 });
    }
    // only when the selection changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, selectedId]);

  // Keep the map sized right when the sidebar opens or closes.
  useEffect(() => {
    if (!ready) return undefined;
    const t = setTimeout(() => mapRef.current && mapRef.current.invalidateSize(), 260);
    return () => clearTimeout(t);
  }, [ready, resizeKey]);

  return <div ref={boxRef} className={`map ${placingId ? 'placing' : ''}`} />;
}
