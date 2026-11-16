'use client';

import { toSgd } from '@/lib/fx';

const DEFAULT_EMOJI = { Food: '🍽️', Cafe: '☕', Shopping: '🛍️' };

export default function CategoryTable({ category, visits, favs, me, fx, onFav, onAddToItinerary, onEdit, onNew }) {
  const rows = visits.filter((v) => v.category === category);
  const isMyFav = (id) => favs.some((f) => f.visit_id === id && f.user_id === me);
  const typeHeader = category === 'Shopping' ? 'Apparel type' : 'Cuisine type';

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h2>{category}</h2>
          <p className="muted">
            Avg S$ uses the KRW→SGD {fx ? fx.label : 'rate (loading…)'}. Tap “+ Itinerary” to put a place in your calendar.
          </p>
        </div>
        <button className="btn" onClick={onNew}>
          + New visit
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Name</th>
              <th>{typeHeader}</th>
              <th>Address</th>
              <th>Postal</th>
              <th>Cost ₩</th>
              <th>Avg S$</th>
              <th>Reviews</th>
              <th>Wait</th>
              <th>Hours</th>
              <th>Naver</th>
              <th>★</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={13} className="muted">
                  No {category.toLowerCase()} places yet. Add one with “+ New visit”.
                </td>
              </tr>
            )}
            {rows.map((v) => {
              const sgd = toSgd(v.cost_krw, fx?.rate);
              return (
                <tr key={v.id}>
                  <td className="emoji">{v.emoji || DEFAULT_EMOJI[category]}</td>
                  <td>{v.name}</td>
                  <td>{v.subtype || <span className="muted">—</span>}</td>
                  <td>{v.address || <span className="muted">—</span>}</td>
                  <td>{v.postal || <span className="muted">—</span>}</td>
                  <td>{v.cost_krw != null ? `₩${v.cost_krw.toLocaleString('en-US')}` : <span className="muted">—</span>}</td>
                  <td>{sgd != null ? `S$${sgd.toFixed(2)}` : <span className="muted">—</span>}</td>
                  <td>{v.stars != null ? `★${Number(v.stars).toFixed(1)}` : <span className="muted">—</span>}</td>
                  <td>{v.wait_min != null ? `${v.wait_min} min` : <span className="muted">—</span>}</td>
                  <td className="nowrap">
                    {v.open_time && v.close_time ? `${v.open_time}–${v.close_time}` : <span className="muted">—</span>}
                  </td>
                  <td>
                    {v.naver_url ? (
                      <a href={v.naver_url} target="_blank" rel="noreferrer">
                        Naver ↗
                      </a>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    <button
                      className={`star ${isMyFav(v.id) ? 'on' : ''}`}
                      onClick={() => onFav(v)}
                      title={isMyFav(v.id) ? 'Remove from favourites' : 'Add to favourites'}
                    >
                      {isMyFav(v.id) ? '★' : '☆'}
                    </button>
                  </td>
                  <td className="nowrap">
                    <button className="btn small primary" onClick={() => onAddToItinerary(v)}>
                      + Itinerary
                    </button>{' '}
                    <button className="btn small" onClick={() => onEdit(v)}>
                      Edit
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
