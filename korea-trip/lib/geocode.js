// Map helpers: Seoul bounds, address lookup, and parsing pasted coordinates.

// The map is locked to this box (Seoul city limits, with a small margin).
export const SEOUL_BOUNDS = [
  [37.405, 126.72], // south-west
  [37.725, 127.27], // north-east
];
export const SEOUL_CENTER = [37.5585, 126.955]; // between Yonsei, Hongdae and the city centre

export function insideSeoul(lat, lng) {
  return (
    lat >= SEOUL_BOUNDS[0][0] && lat <= SEOUL_BOUNDS[1][0] && lng >= SEOUL_BOUNDS[0][1] && lng <= SEOUL_BOUNDS[1][1]
  );
}

/**
 * Looks up an address with OpenStreetMap's free Nominatim service.
 * Their rules allow light use: at most 1 request per second, which the caller must respect.
 * Romanised Korean addresses don't always match; when nothing is found, place the pin by hand.
 */
export async function geocodeAddress(address) {
  if (!address) return null;
  const params = new URLSearchParams({
    format: 'json',
    limit: '1',
    countrycodes: 'kr',
    viewbox: `${SEOUL_BOUNDS[0][1]},${SEOUL_BOUNDS[1][0]},${SEOUL_BOUNDS[1][1]},${SEOUL_BOUNDS[0][0]}`,
    bounded: '1',
    'accept-language': 'en',
    q: /seoul/i.test(address) ? address : `${address}, Seoul`,
  });
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!res.ok) return null;
  const list = await res.json();
  if (!Array.isArray(list) || list.length === 0) return null;
  const lat = Number(list[0].lat);
  const lng = Number(list[0].lon);
  return insideSeoul(lat, lng) ? { lat, lng } : null;
}

// Accepts "37.5571, 126.9368" (what Google Maps copies when you right-click a spot).
export function parseLatLng(text) {
  const m = String(text || '')
    .trim()
    .match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
