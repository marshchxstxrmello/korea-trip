// KRW → SGD rate from the free Frankfurter API (European Central Bank rates).
// Until 22-Dec-26 it uses the latest rate; from then on it uses the 22-Dec-26 rate.

const RATE_DATE = '2026-12-22';
const FALLBACK = { rate: 0.00086, date: null, label: 'approximate rate (live rate unavailable)' };

export async function fetchKrwSgd() {
  const today = new Date().toISOString().slice(0, 10);
  const path = today >= RATE_DATE ? RATE_DATE : 'latest';
  try {
    const res = await fetch(`https://api.frankfurter.dev/v1/${path}?base=KRW&symbols=SGD`);
    if (!res.ok) throw new Error(String(res.status));
    const json = await res.json();
    const rate = json?.rates?.SGD;
    if (typeof rate !== 'number') throw new Error('no rate');
    return {
      rate,
      date: json.date,
      label: path === RATE_DATE ? `rate of ${json.date}` : `latest rate (${json.date}); switches to the 22-Dec-26 rate on that day`,
    };
  } catch (e) {
    return FALLBACK;
  }
}

export function toSgd(krw, rate) {
  if (krw == null || !rate) return null;
  return krw * rate;
}
