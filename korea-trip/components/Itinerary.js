'use client';

import { useEffect, useRef, useState } from 'react';
import {
  TRIP_START,
  TRIP_END,
  WEEK_COUNT,
  addDays,
  fmtDayLong,
  hhmmToMin,
  minToHHMM,
  fmtDuration,
  slotColour,
  COLOUR_LABEL,
} from '@/lib/time';

const ROW_H = 40; // pixels per hour
const TIME_COL = 56; // pixels

/**
 * mySlots:     slots I own
 * joinedSlots: slots I was invited to and accepted
 */
export default function Itinerary({
  me,
  mySlots,
  joinedSlots,
  invites,
  profiles,
  visitById,
  nameOf,
  onRemove,
  onMove,
  onInvite,
  onLeave,
}) {
  const [week, setWeek] = useState(0);
  const [selected, setSelected] = useState(null); // slot id
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 8 * ROW_H; // open at 0800
  }, []);

  const weekStart = addDays(TRIP_START, week * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const all = [
    ...mySlots.map((s) => ({ ...s, mine: true })),
    ...joinedSlots.map((s) => ({ ...s, mine: false })),
  ];
  const inWeek = all.filter((s) => days.includes(s.day));
  const sel = all.find((s) => s.id === selected) || null;
  const selInvites = sel ? invites.filter((i) => i.slot_id === sel.id) : [];
  const invitable = sel
    ? profiles.filter((p) => p.id !== me && !selInvites.some((i) => i.user_id === p.id))
    : [];

  function changeWeek(n) {
    setWeek(n);
    setSelected(null);
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h2>My itinerary</h2>
          <p className="muted">21-Dec-26 → 11-Jan-27 · 7 days at a time · tap a slot to select it</p>
        </div>
        <div className="week-nav">
          <button className="btn" disabled={week === 0} onClick={() => changeWeek(week - 1)}>
            ◀ Previous week
          </button>
          <span className="week-label">
            Week {week + 1} of {WEEK_COUNT}
          </span>
          <button className="btn" disabled={week === WEEK_COUNT - 1} onClick={() => changeWeek(week + 1)}>
            Next week (Mon) ▶
          </button>
        </div>
      </div>

      {sel && (
        <div className="slot-toolbar">
          <div>
            <strong>
              {visitById[sel.visit_id]?.emoji} {visitById[sel.visit_id]?.name || 'Removed place'}
            </strong>{' '}
            · {fmtDayLong(sel.day)} {sel.start_time} for {fmtDuration(sel.duration)}
            {!sel.mine && <span className="muted"> · {nameOf(sel.owner_id)}'s slot</span>}
            {selInvites.length > 0 && (
              <div className="muted small">
                Invited:{' '}
                {selInvites.map((i) => `${nameOf(i.user_id)} (${i.status})`).join(', ')}
              </div>
            )}
          </div>
          <div className="toolbar-actions">
            {sel.mine ? (
              <>
                <button className="btn small" onClick={() => onMove(sel)}>
                  ↔ Move
                </button>
                <select
                  className="small-select"
                  value=""
                  onChange={(e) => {
                    if (e.target.value) onInvite(sel, e.target.value);
                  }}
                >
                  <option value="">👥 Invite username…</option>
                  {invitable.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.username}
                    </option>
                  ))}
                </select>
                <button
                  className="btn small danger"
                  onClick={async () => {
                    if (await onRemove(sel)) setSelected(null);
                  }}
                >
                  🗑 Delete
                </button>
              </>
            ) : (
              <button
                className="btn small danger"
                onClick={async () => {
                  if (await onLeave(sel)) setSelected(null);
                }}
              >
                Leave this slot
              </button>
            )}
            <button className="icon-btn" onClick={() => setSelected(null)} aria-label="Deselect">
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="cal">
        <div className="cal-head" style={{ gridTemplateColumns: `${TIME_COL}px repeat(7, 1fr)` }}>
          <div />
          {days.map((d) => (
            <div key={d} className={d > TRIP_END ? 'out' : ''}>
              {d > TRIP_END ? '—' : fmtDayLong(d)}
            </div>
          ))}
        </div>
        <div className="cal-scroll" ref={scrollRef}>
          <div className="cal-body" style={{ height: 24 * ROW_H }}>
            {Array.from({ length: 24 }, (_, h) => (
              <div key={h} className="cal-row" style={{ top: h * ROW_H, height: ROW_H }}>
                <span className="cal-time" style={{ width: TIME_COL }}>
                  {minToHHMM(h * 60)}
                </span>
              </div>
            ))}
            {days.map((d, col) =>
              d > TRIP_END ? (
                <div
                  key={d}
                  className="cal-out"
                  style={{
                    left: `calc(${TIME_COL}px + (100% - ${TIME_COL}px) * ${col} / 7)`,
                    width: `calc((100% - ${TIME_COL}px) / 7)`,
                  }}
                />
              ) : null
            )}
            {inWeek.map((s) => {
              const v = visitById[s.visit_id];
              const col = days.indexOf(s.day);
              const startMin = hhmmToMin(s.start_time) || 0;
              const dur = hhmmToMin(s.duration) || 60;
              const colour = slotColour(v, s.start_time);
              const slotInvites = invites.filter((i) => i.slot_id === s.id && i.status !== 'declined');
              return (
                <button
                  key={s.id}
                  className={`slot ${colour} ${selected === s.id ? 'selected' : ''} ${s.mine ? '' : 'joined'}`}
                  title={COLOUR_LABEL[colour]}
                  onClick={() => setSelected(s.id)}
                  style={{
                    top: (startMin / 60) * ROW_H + 1,
                    height: Math.max((Math.min(dur, 1440 - startMin) / 60) * ROW_H - 2, 20),
                    left: `calc(${TIME_COL}px + (100% - ${TIME_COL}px) * ${col} / 7 + 2px)`,
                    width: `calc((100% - ${TIME_COL}px) / 7 - 4px)`,
                  }}
                >
                  <strong>
                    {v?.emoji} {v?.name || 'Removed place'}
                  </strong>
                  <span>
                    {s.start_time} · {fmtDuration(s.duration)}
                    {colour === 'unknown' ? ' · hours?' : ''}
                  </span>
                  {!s.mine && <span>👥 with {nameOf(s.owner_id)}</span>}
                  {s.mine && slotInvites.length > 0 && <span>👥 {slotInvites.map((i) => nameOf(i.user_id)).join(', ')}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="legend">
        <span className="pill red">● Not open at that time</span>
        <span className="pill yellow">● Starts within 1 h of closing</span>
        <span className="pill green">● All other cases</span>
        <span className="pill unknown">? Opening hours not filled in</span>
      </div>
    </div>
  );
}
