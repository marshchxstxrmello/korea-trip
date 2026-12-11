'use client';

import { useEffect, useState } from 'react';
import { fetchWeather, describe, LOCATION } from '@/lib/weather';

const ONE_HOUR = 60 * 60 * 1000;

function hourLabel(isoLocal) {
  // "2026-12-21T14:00" -> "21/12 1400"
  return `${isoLocal.slice(8, 10)}/${isoLocal.slice(5, 7)} ${isoLocal.slice(11, 13)}00`;
}

export default function Weather() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState('forecast'); // 'forecast' | 'history'
  const [updated, setUpdated] = useState(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const json = await fetchWeather();
        if (!alive) return;
        setData(json);
        setError('');
        setUpdated(new Date());
      } catch (e) {
        if (alive) setError(e.message);
      }
    }
    load();
    const timer = setInterval(load, ONE_HOUR); // hourly reading
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  if (error) return <div className="panel"><p className="error">Couldn't load weather: {error}</p></div>;
  if (!data) return <div className="panel">Loading weather…</div>;

  const cur = data.current || {};
  const now = describe(cur.weather_code, cur.wind_speed_10m);
  const h = data.hourly;
  const nowIdx = Math.max(0, h.time.findIndex((t) => t >= (cur.time || '').slice(0, 13)));
  const range =
    view === 'forecast'
      ? h.time.map((t, i) => i).slice(nowIdx, nowIdx + 24)
      : h.time.map((t, i) => i).slice(Math.max(0, nowIdx - 24), nowIdx);

  return (
    <div className="panel">
      <h2>Weather — {LOCATION.name}</h2>
      <p className="muted">
        Open-Meteo, refreshed hourly{updated ? ` · last update ${updated.toTimeString().slice(0, 5).replace(':', '')}` : ''}
      </p>

      <div className="weather-cards">
        <div className="card big">
          <div className="card-label">Condition</div>
          <div className="card-value">
            {now.icon} {now.label}
          </div>
        </div>
        <div className="card big">
          <div className="card-label">Temperature</div>
          <div className="card-value">{cur.temperature_2m != null ? `${Math.round(cur.temperature_2m)} °C` : '—'}</div>
        </div>
        <div className="card big">
          <div className="card-label">Humidity</div>
          <div className="card-value">{cur.relative_humidity_2m != null ? `${cur.relative_humidity_2m} %` : '—'}</div>
        </div>
        <div className="card big">
          <div className="card-label">Wind</div>
          <div className="card-value">{cur.wind_speed_10m != null ? `${Math.round(cur.wind_speed_10m)} km/h` : '—'}</div>
        </div>
      </div>

      <div className="tabs-inline">
        <button className={view === 'forecast' ? 'active' : ''} onClick={() => setView('forecast')}>
          Next 24 h (forecast)
        </button>
        <button className={view === 'history' ? 'active' : ''} onClick={() => setView('history')}>
          Past 24 h (history)
        </button>
      </div>

      <div className="hourly">
        {range.map((i) => {
          const d = describe(h.weather_code[i], h.wind_speed_10m[i]);
          return (
            <div key={h.time[i]} className="hour">
              <div className="muted small">{hourLabel(h.time[i])}</div>
              <div className="hour-icon">{d.icon}</div>
              <div>{Math.round(h.temperature_2m[i])}°</div>
              <div className="muted small">{h.relative_humidity_2m[i]}%</div>
            </div>
          );
        })}
      </div>
      <p className="muted small">The 7-day forecast only reaches the trip once it's within a week away.</p>
    </div>
  );
}
