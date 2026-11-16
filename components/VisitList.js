'use client';

import { useState } from 'react';

export default function VisitList({ visits, favs, me, nameOf, onNew, onRemove, onEdit }) {
  const [filter, setFilter] = useState('All');
  const shown = filter === 'All' ? visits : visits.filter((v) => v.category === filter);
  const favCount = (id) => favs.filter((f) => f.visit_id === id).length;

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h2>List of all visits</h2>
          <p className="muted">Everything from Food, Cafe and Shopping in one list. Anyone can add a place.</p>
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
              <th>Category</th>
              <th>Address</th>
              <th>Postal</th>
              <th>Naver link</th>
              <th>Added by</th>
              <th>★</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={9} className="muted">
                  Nothing here yet.
                </td>
              </tr>
            )}
            {shown.map((v) => {
              const canRemove = !v.added_by || v.added_by === me;
              return (
                <tr key={v.id}>
                  <td className="muted">V{String(v.id).padStart(2, '0')}</td>
                  <td>
                    {v.emoji} {v.name}
                  </td>
                  <td>{v.category}</td>
                  <td>{v.address || <span className="muted">—</span>}</td>
                  <td>{v.postal || <span className="muted">—</span>}</td>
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
  );
}
