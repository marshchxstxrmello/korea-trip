// Hourly weather for Yonsei University, Seoul, from Open-Meteo (free, no key).
// Past 24 hours (history) + next 7 days (forecast).

export const LOCATION = { name: 'Yonsei, Seoul', lat: 37.5658, lon: 126.9386 };

export async function fetchWeather() {
  const params = new URLSearchParams({
    latitude: String(LOCATION.lat),
    longitude: String(LOCATION.lon),
    current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
    past_days: '1',
    forecast_days: '7',
    timezone: 'Asia/Seoul',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error(`Weather request failed (${res.status})`);
  return res.json();
}

// Turns Open-Meteo's weather code + wind into the dashboard's simple labels.
export function describe(code, windKmh) {
  if (windKmh != null && windKmh >= 30) return { label: 'Windy', icon: '💨' };
  if (code == null) return { label: '—', icon: '❔' };
  if (code === 0 || code === 1) return { label: 'Sunny', icon: '☀️' };
  if (code === 2 || code === 3) return { label: 'Cloudy', icon: '☁️' };
  if (code === 45 || code === 48) return { label: 'Foggy', icon: '🌫️' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: 'Snowy', icon: '🌨️' };
  if (code >= 95) return { label: 'Stormy', icon: '⛈️' };
  return { label: 'Rainy', icon: '🌧️' }; // drizzle, rain, showers
}
