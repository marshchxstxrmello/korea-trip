'use client';

import { useMemo, useState } from 'react';
import VisitMap, { CATEGORY_COLOUR } from '@/components/VisitMap';
import Icon from '@/components/Icons';
import { toSgd } from '@/lib/fx';

// Straight-line distance in metres between two { lat, lng } points.
function metresBetween(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtDistance = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
// About 80 m a minute on foot; straight lines are shorter than streets, so this is a rough guide.
const walkMinutes = (m) => Math.max(1, Math.round((m * 1.3) / 80));

export default function VisitList({
  visits,
  favs,
  me,
  fx,
  nameOf,
  selectedId,
  onSelect,
  placingId,
  onStartPlacing,
  onPlace,
  onAutoLocate,
  locating,
  resizeKey,
  onNew,
  onRemove,
  onEdit,
  onFav,
  onAddToItinerary,
}) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [here, setHere] = useState(null); // { lat, lng } once the user taps "my location"

  const distanceTo = (v) => (here && v.lat != null && v.lng != null ? metresBetween(here, v) : null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = visits.filter(
      (v) =>
        (filter === 'All' || v.category === filter) &&
        (!q || `${v.name} ${v.address || ''} ${v.subtype || ''}`.toLowerCase().includes(q))
    );
    if (!here) return list;
    // Nearest first; places without a pin go last.
    const d = (v) => (v.lat != null && v.lng != null ? metresBetween(here, v) : Infinity);
    return [...list].sort((a, b) => d(a) - d(b));
  }, [visits, filter, query, here]);

  const pinned = visits.filter((v) => v.lat != null && v.lng != null).length;
  const unpinned = visits.filter((v) => v.lat == null || v.lng == null);
  const sel = visits.find((v) => v.id === selectedId) || null;
  const placing = visits.find((v) => v.id === placingId) || null;
  const favCount = (id) => favs.filter((f) => f.visit_id === id).length;
  const isMyFav = (id) => favs.some((f) => f.visit_id === id && f.user_id === me);

  return (
    <div className="stack">
      {/* ───── Map ───── */}
      <div className="map-shell">
        <VisitMap
          visits={shown}
          selectedId={selectedId}
          onSelect={onSelect}
          placingId={placingId}
          onPlace={onPlace}
          onLocate={setHere}
          resizeKey={resizeKey}
        />

        <div className="map-search">
          <Icon name="search" />
          <input placeholder="Search places…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <span className="kbd">
            {pinned}/{visits.length} on map
          </span>
        </div>

        <div className="map-legend">
          {Object.entries(CATEGORY_COLOUR).map(([cat, colour]) => (
            <span key={cat}>
              <i style={{ background: colour }} /> {cat}
            </span>
          ))}
        </div>

        {placing ? (
          <div className="map-banner">
            <Icon name="target" /> Click on the map to place <strong>{placing.name}</strong>
            <button className="btn small" onClick={() => onStartPlacing(null)}>
              Cancel
            </button>
          </div>
        ) : (
          unpinned.length > 0 && (
            <div className="map-banner subtle">
              {unpinned.length} place{unpinned.length > 1 ? 's' : ''} not on the map yet
              <button className="btn small" disabled={locating} onClick={onAutoLocate}>
                {locating ? 'Locating…' : 'Auto-locate from address'}
              </button>
              <select
                className="small-select"
                value=""
                onChange={(e) => e.target.value && onStartPlacing(Number(e.target.value))}
              >
                <option value="">Place a pin by hand…</option>
                {unpinned.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )
        )}

        {sel && !placing && (
          <div className="map-card">
            <div className="map-card-head">
              <span className="chip">
                {sel.emoji} {sel.name}
                <i className="dot" style={{ background: CATEGORY_COLOUR[sel.category] }} />
              </span>
              <span className="tag">{sel.category}</span>
              <button className="icon-btn" onClick={() => onSelect(null)} aria-label="Close">
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="map-card-addr muted">
              {distanceTo(sel) != null && (
                <span className="near-me">
                  {fmtDistance(distanceTo(sel))} · ~{walkMinutes(distanceTo(sel))} min walk ·{' '}
                </span>
              )}
              {sel.address || 'Address not filled in'}
            </div>
            <div className="map-card-stats">
              <div>
                <label>Hours</label>
                <strong>{sel.open_time && sel.close_time ? `${sel.open_time}–${sel.close_time}` : '—'}</strong>
              </div>
              <div>
                <label>Cost</label>
                <strong>
                  {sel.cost_krw != null
                    ? `₩${sel.cost_krw.toLocaleString('en-US')} · S$${toSgd(sel.cost_krw, fx?.rate)?.toFixed(2) ?? '—'}`
                    : '—'}
                </strong>
              </div>
              <div>
                <label>Reviews</label>
                <strong>{sel.stars != null ? `★ ${Number(sel.stars).toFixed(1)}` : '—'}</strong>
              </div>
              <div>
                <label>{sel.category === 'Shopping' ? 'Apparel' : 'Cuisine'}</label>
                <strong>{sel.subtype || '—'}</strong>
              </div>
            </div>
            <div className="map-card-actions">
              <button className={`star ${isMyFav(sel.id) ? 'on' : ''}`} onClick={() => onFav(sel)} title="Favourite">
                {isMyFav(sel.id) ? '★' : '☆'}
              </button>
              {sel.lat != null && sel.lng != null && (
                <a
                  className="btn small"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${sel.lat},${sel.lng}&travelmode=walking`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Icon name="walk" size={15} /> Directions
                </a>
              )}
              {sel.naver_url && (
                <a className="btn small" href={sel.naver_url} target="_blank" rel="noreferrer">
                  Naver ↗
                </a>
              )}
              <button className="btn small" onClick={() => onStartPlacing(sel.id)}>
                Move pin
              </button>
              <button className="btn small" onClick={() => onEdit(sel)}>
                Edit
              </button>
              <button className="btn small primary" onClick={() => onAddToItinerary(sel)}>
                + Itinerary
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ───── Table ───── */}
      <div className="panel">
        <div className="panel-head">
          <div>
            <h2>List of all visits</h2>
            <p className="muted">
              {here
                ? 'Nearest to you first. Click a name to find it on the map.'
                : 'Food, Cafe and Shopping in one list. Tap the location button on the map to sort by distance.'}
            </p>
          </div>
          <button className="btn primary" onClick={onNew}>
            + New visit
          </button>
        </div>

        <div className="tabs-inline">
          {['All', 'Food', 'Cafe', 'Shopping'].map((c) => (
            <button key={c} className={filter === c ? 'active' : ''} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                {here && <th>Distance</th>}
                <th>Category</th>
                <th>Address</th>
                <th>Postal</th>
                <th>Naver link</th>
                <th>Added by</th>
                <th>★</th>
                <th>Map</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td colSpan={here ? 11 : 10} className="muted">
                    Nothing here yet.
                  </td>
                </tr>
              )}
              {shown.map((v) => {
                const canRemove = !v.added_by || v.added_by === me;
                const onMap = v.lat != null && v.lng != null;
                return (
                  <tr key={v.id} className={v.id === selectedId ? 'row-sel' : ''}>
                    <td className="muted mono">V{String(v.id).padStart(2, '0')}</td>
                    <td>
                      <button
                        className="link-row"
                        onClick={() => {
                          onSelect(v.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        {v.emoji} {v.name}
                      </button>
                    </td>
                    {here && (
                      <td className="mono nowrap">
                        {distanceTo(v) != null ? fmtDistance(distanceTo(v)) : <span className="muted">—</span>}
                      </td>
                    )}
                    <td>
                      <span className="cat" style={{ '--cat': CATEGORY_COLOUR[v.category] }}>
                        {v.category}
                      </span>
                    </td>
                    <td>{v.address || <span className="muted">—</span>}</td>
                    <td className="mono">{v.postal || <span className="muted">—</span>}</td>
                    <td>
                      {v.naver_url ? (
                        <a href={v.naver_url} target="_blank" rel="noreferrer">
                          Naver ↗
                        </a>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>{v.added_by ? nameOf(v.added_by) : <span className="muted">starter list</span>}</td>
                    <td>{favCount(v.id) || ''}</td>
                    <td>{onMap ? '📍' : <span className="muted">—</span>}</td>
                    <td className="nowrap">
                      <button className="btn small" onClick={() => onEdit(v)}>
                        Edit
                      </button>{' '}
                      {canRemove && (
                        <button className="btn small danger" onClick={() => onRemove(v)}>
                          ✕ Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
