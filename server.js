import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.use(express.json({ limit: '2mb' }));

// Health check for Cloud Run
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'smart-wardrobe', timestamp: new Date().toISOString() });
});

// Live weather proxy (uses Open-Meteo free public API, with graceful fallback)
const CITY_COORDS = {
  taipei: { name: '台北', lat: 25.033, lon: 121.5654 },
  shanghai: { name: '上海', lat: 31.2304, lon: 121.4737 },
  beijing: { name: '北京', lat: 39.9042, lon: 116.4074 },
  tokyo: { name: '东京', lat: 35.6762, lon: 139.6503 },
  london: { name: '伦敦', lat: 51.5072, lon: -0.1276 },
  newyork: { name: '纽约', lat: 40.7128, lon: -74.006 },
  paris: { name: '巴黎', lat: 48.8566, lon: 2.3522 },
};

function mapWeatherCode(code) {
  if (code === 0) return { label: '晴朗', tag: 'sunny' };
  if (code <= 3) return { label: '多云', tag: 'cloudy' };
  if (code <= 48) return { label: '薄雾', tag: 'mist' };
  if (code <= 67) return { label: '小雨', tag: 'rain' };
  if (code <= 77) return { label: '降雪', tag: 'snow' };
  if (code <= 82) return { label: '阵雨', tag: 'rain' };
  return { label: '阴雨', tag: 'rain' };
}

app.get('/api/weather', async (req, res) => {
  const key = String(req.query.city || 'taipei').toLowerCase();
  const city = CITY_COORDS[key] || CITY_COORDS.taipei;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
    const r = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!r.ok) throw new Error('weather upstream error');
    const data = await r.json();
    const cur = data.current || {};
    const mapped = mapWeatherCode(Number(cur.weather_code ?? 1));
    return res.json({
      cityKey: key,
      cityName: city.name,
      tempC: Math.round(Number(cur.temperature_2m ?? 20)),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 60)),
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 12)),
      label: mapped.label,
      tag: mapped.tag,
      source: 'live',
    });
  } catch {
    return res.json({
      cityKey: key,
      cityName: city.name,
      tempC: key === 'beijing' ? 6 : key === 'london' ? 11 : key === 'taipei' ? 21 : 17,
      humidity: 58,
      windKmh: 11,
      label: key === 'london' ? '小雨' : '多云',
      tag: key === 'london' ? 'rain' : 'cloudy',
      source: 'fallback',
    });
  }
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: 'index.html' }));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Smart Wardrobe server listening at http://localhost:${PORT}`);
});
