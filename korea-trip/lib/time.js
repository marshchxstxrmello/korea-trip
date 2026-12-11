// All times are 24-hour HHMM strings ("0000" to "2359").

export const TRIP_START = '2026-12-21'; // a Monday
export const TRIP_END = '2027-01-11';
export const WEEK_COUNT = 4; // 21 Dec, 28 Dec, 4 Jan, 11 Jan

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

// "2026-12-21" -> Date at UTC midnight (avoids time-zone surprises)
function isoToDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function dateToIso(dt) {
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function addDays(iso, n) {
  const dt = isoToDate(iso);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dateToIso(dt);
}

// Every trip day as "YYYY-MM-DD"
export function tripDays() {
  const days = [];
  let d = TRIP_START;
  while (d <= TRIP_END) {
    days.push(d);
    d = addDays(d, 1);
  }
  return days;
}

// "2026-12-21" -> "21-Dec-26"
export function fmtDay(iso) {
  const dt = isoToDate(iso);
  return `${pad2(dt.getUTCDate())}-${MONTHS[dt.getUTCMonth()]}-${String(dt.getUTCFullYear()).slice(2)}`;
}

// "2026-12-21" -> "Mon 21-Dec-26"
export function fmtDayLong(iso) {
  return `${WEEKDAYS[isoToDate(iso).getUTCDay()]} ${fmtDay(iso)}`;
}

export function isValidHHMM(s) {
  return typeof s === 'string' && /^([01][0-9]|2[0-3])[0-5][0-9]$/.test(s);
}

export function isValidDuration(s) {
  return typeof s === 'string' && /^[0-9][0-9][0-5][0-9]$/.test(s) && s !== '0000';
}

// "1430" -> 870 minutes
export function hhmmToMin(s) {
  if (!s || !/^\d{4}$/.test(s)) return null;
  return Number(s.slice(0, 2)) * 60 + Number(s.slice(2));
}

// 870 -> "1430"
export function minToHHMM(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return pad2(Math.floor(m / 60)) + pad2(m % 60);
}

// "0130" -> "1h30"
export function fmtDuration(s) {
  const m = hhmmToMin(s);
  if (m == null) return s;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h && r) return `${h}h${pad2(r)}`;
  if (h) return `${h}h`;
  return `${r}min`;
}

/**
 * Colour rule for a calendar slot, using the visit's opening hours:
 *  - 'red'     the place is not open when the slot starts
 *  - 'yellow'  the slot starts in the last hour before closing
 *  - 'green'   all other cases
 *  - 'unknown' opening hours not filled in yet (shown green with a "?")
 * Handles places that close after midnight (e.g. 1700–0200).
 */
export function slotColour(visit, startHHMM) {
  const open = hhmmToMin(visit?.open_time);
  let close = hhmmToMin(visit?.close_time);
  let start = hhmmToMin(startHHMM);
  if (open == null || close == null || start == null) return 'unknown';
  if (close <= open) close += 1440; // closes after midnight
  if (start < open && start + 1440 < close) start += 1440; // early-morning start, still open from last night
  if (start < open || start >= close) return 'red';
  if (start >= close - 60) return 'yellow';
  return 'green';
}

export const COLOUR_LABEL = {
  red: 'Not open at this time',
  yellow: 'Starts within 1 hour of closing',
  green: 'Open',
  unknown: 'Opening hours not filled in yet',
};
