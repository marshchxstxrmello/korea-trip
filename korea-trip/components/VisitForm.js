'use client';

import { useState } from 'react';
import { isValidHHMM } from '@/lib/time';
import { parseLatLng, insideSeoul } from '@/lib/geocode';

const CATEGORIES = ['Food', 'Cafe', 'Shopping'];

function blankToNull(v) {
  const s = typeof v === 'string' ? v.trim() : v;
  return s === '' || s == null ? null : s;
}

/**
 * mode "new": the 5 fields for a new entry (Name, Category, Address, Postal, Naver link).
 *             Any of them can be left blank.
 * mode "edit": every field, so friends can fill in cost, reviews, hours, etc.
 */
export default function VisitForm({ mode, initial = {}, onSave, onCancel }) {
  const [f, setF] = useState({
    name: initial.name || '',
    category: initial.category || 'Food',
    address: initial.address || '',
    postal: initial.postal || '',
    naver_url: initial.naver_url || '',
    subtype: initial.subtype || '',
    cost_krw: initial.cost_krw ?? '',
    stars: initial.stars ?? '',
    wait_min: initial.wait_min ?? '',
    open_time: initial.open_time || '',
    close_time: initial.close_time || '',
    emoji: initial.emoji || '',
    notes: initial.notes || '',
    pin: initial.lat != null && initial.lng != null ? `${initial.lat}, ${initial.lng}` : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const out = {
      name: blankToNull(f.name) || 'Untitled place',
      category: f.category,
      address: blankToNull(f.address),
      postal: blankToNull(f.postal),
      naver_url: blankToNull(f.naver_url),
    };
    if (mode === 'edit') {
      const open = blankToNull(f.open_time);
      const close = blankToNull(f.close_time);
      if ((open && !isValidHHMM(open)) || (close && !isValidHHMM(close))) {
        setError('Opening hours must be 24-hour HHMM, from 0000 to 2359 (e.g. 0930, 2200).');
        return;
      }
      const num = (v) => (blankToNull(String(v)) == null ? null : Number(v));
      const cost = num(f.cost_krw);
      const stars = num(f.stars);
      const wait = num(f.wait_min);
      if ([cost, stars, wait].some((n) => n != null && Number.isNaN(n))) {
        setError('Cost, reviews and waiting time must be numbers.');
        return;
      }
      if (stars != null && (stars < 0 || stars > 5)) {
        setError('Reviews must be between 0 and 5 stars.');
        return;
      }
      let lat = null;
      let lng = null;
      if (blankToNull(f.pin)) {
        const p = parseLatLng(f.pin);
        if (!p || !insideSeoul(p.lat, p.lng)) {
          setError('Map pin must be "latitude, longitude" inside Seoul, e.g. 37.5571, 126.9368.');
          return;
        }
        lat = p.lat;
        lng = p.lng;
      }
      Object.assign(out, {
        lat,
        lng,
        subtype: blankToNull(f.subtype),
        cost_krw: cost == null ? null : Math.round(cost),
        stars,
        wait_min: wait == null ? null : Math.round(wait),
        open_time: open,
        close_time: close,
        emoji: blankToNull(f.emoji),
        notes: blankToNull(f.notes),
      });
    }
    setBusy(true);
    const ok = await onSave(out);
    setBusy(false);
    if (!ok) setError('Could not save. Check your connection and try again.');
  }

  const typeLabel = f.category === 'Shopping' ? 'Apparel type' : 'Cuisine type';

  return (
    <form className="form" onSubmit={submit}>
      {mode === 'new' && <p className="muted">Fill in what you know — every field can be left blank.</p>}
      <label>
        Name
        <input value={f.name} onChange={set('name')} autoFocus />
      </label>
      <label>
        Category
        <select value={f.category} onChange={set('category')}>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Address
        <input value={f.address} onChange={set('address')} />
      </label>
      <label>
        Postal
        <input value={f.postal} onChange={set('postal')} inputMode="numeric" />
      </label>
      <label>
        Naver link
        <input value={f.naver_url} onChange={set('naver_url')} placeholder="https://naver.me/…" />
      </label>

      {mode === 'edit' && (
        <>
          <div className="form-row">
            <label>
              {typeLabel}
              <input value={f.subtype} onChange={set('subtype')} />
            </label>
            <label>
              Emoji
              <input value={f.emoji} onChange={set('emoji')} placeholder="🍜" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Average cost (₩)
              <input value={f.cost_krw} onChange={set('cost_krw')} inputMode="numeric" />
            </label>
            <label>
              Reviews (0–5 ★)
              <input value={f.stars} onChange={set('stars')} inputMode="decimal" />
            </label>
            <label>
              Waiting time (min)
              <input value={f.wait_min} onChange={set('wait_min')} inputMode="numeric" />
            </label>
          </div>
          <div className="form-row">
            <label>
              Opens (HHMM)
              <input value={f.open_time} onChange={set('open_time')} placeholder="1100" maxLength={4} />
            </label>
            <label>
              Closes (HHMM)
              <input value={f.close_time} onChange={set('close_time')} placeholder="2200" maxLength={4} />
            </label>
          </div>
          <label>
            Map pin (latitude, longitude)
            <input value={f.pin} onChange={set('pin')} placeholder="37.5571, 126.9368" />
            <span className="hint">Tip: in Google Maps, right-click the place and click the numbers at the top to copy them.</span>
          </label>
          <label>
            Notes
            <input value={f.notes} onChange={set('notes')} />
          </label>
        </>
      )}

      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'Saving…' : mode === 'new' ? 'Add visit' : 'Save'}
        </button>
      </div>
    </form>
  );
}
