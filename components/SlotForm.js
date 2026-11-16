'use client';

import { useState } from 'react';
import {
  tripDays,
  fmtDayLong,
  isValidHHMM,
  isValidDuration,
  slotColour,
  COLOUR_LABEL,
  TRIP_START,
} from '@/lib/time';

/**
 * Asks for Day (DD-MMM-YY), Start Time (HHMM, 24-hour) and Duration (HHMM).
 * Used to add a visit to the itinerary, and to move an existing slot.
 */
export default function SlotForm({ visit, initial, submitLabel, onSave, onCancel }) {
  const [day, setDay] = useState(initial?.day || TRIP_START);
  const [start, setStart] = useState(initial?.start_time || '1200');
  const [duration, setDuration] = useState(initial?.duration || '0100');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const colour = isValidHHMM(start) ? slotColour(visit, start) : null;

  async function submit(e) {
    e.preventDefault();
    if (!isValidHHMM(start)) {
      setError('Start Time must be 24-hour HHMM between 0000 and 2359, e.g. 0930 or 1845.');
      return;
    }
    if (!isValidDuration(duration)) {
      setError('Duration must be HHMM, e.g. 0100 for 1 hour or 0130 for 1½ hours.');
      return;
    }
    setBusy(true);
    const ok = await onSave({ day, start_time: start, duration });
    setBusy(false);
    if (!ok) setError('Could not save. Please try again.');
  }

  return (
    <form className="form" onSubmit={submit}>
      <p>
        <strong>
          {visit?.emoji} {visit?.name}
        </strong>
        <br />
        <span className="muted small">
          Opening hours: {visit?.open_time && visit?.close_time ? `${visit.open_time}–${visit.close_time}` : 'not filled in yet'}
        </span>
      </p>
      <label>
        Day
        <select value={day} onChange={(e) => setDay(e.target.value)}>
          {tripDays().map((d) => (
            <option key={d} value={d}>
              {fmtDayLong(d)}
            </option>
          ))}
        </select>
      </label>
      <div className="form-row">
        <label>
          Start Time (HHMM)
          <input value={start} onChange={(e) => setStart(e.target.value.trim())} maxLength={4} inputMode="numeric" />
        </label>
        <label>
          Duration (HHMM)
          <input value={duration} onChange={(e) => setDuration(e.target.value.trim())} maxLength={4} inputMode="numeric" />
        </label>
      </div>
      {colour && (
        <p className={`pill ${colour}`}>
          {colour === 'unknown' ? '?' : '●'} {COLOUR_LABEL[colour]}
        </p>
      )}
      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
