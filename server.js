import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

const DASHSCOPE_BASE = (process.env.DASHSCOPE_BASE_URL || 'https://dashscope.aliyuncs.com').replace(/\/$/, '');

// Ephemeral media store (30 min TTL, bounded to 80 items) so DashScope aitryon
// can fetch user-uploaded data URLs over HTTPS without requiring a paid GCS bucket.
const MEDIA_TTL_MS = 30 * 60 * 1000;
const mediaStore = new Map();

function pruneMediaStore() {
  const now = Date.now();
  for (const [k, v] of mediaStore.entries()) {
    if (now - v.createdAt > MEDIA_TTL_MS) {
      mediaStore.delete(k);
    }
  }
  while (mediaStore.size > 80) {
    const oldestKey = mediaStore.keys().next().value;
    if (!oldestKey) break;
    mediaStore.delete(oldestKey);
  }
}

function stageImageUrl(input, req) {
  if (!input || typeof input !== 'string') return null;
  if (input.startsWith('https://') || input.startsWith('http://')) {
    return input;
  }
  const match = input.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  pruneMediaStore();
  const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  const token = crypto.randomBytes(16).toString('hex');
  mediaStore.set(token, { mime, buffer, createdAt: Date.now() });
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const host = req.get('host');
  return `${proto}://${host}/api/media/${token}`;
}

app.get('/api/media/:token', (req, res) => {
  pruneMediaStore();
  const entry = mediaStore.get(req.params.token);
  if (!entry) return res.status(404).end();
  res.setHeader('Content-Type', entry.mime);
  res.setHeader('Cache-Control', 'private, max-age=1800');
  return res.send(entry.buffer);
});

// Health check for Cloud Run
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'smart-wardrobe', timestamp: new Date().toISOString() });
});

// Provider readiness check (never exposes secret values)
app.get('/api/ai/status', (_req, res) => {
  const configured = Boolean(process.env.DASHSCOPE_API_KEY);
  res.json({
    provider: 'alibaba-dashscope',
    configured,
    models: {
      recognition: process.env.DASHSCOPE_VL_MODEL || 'qwen-vl-plus',
      tryon: process.env.DASHSCOPE_TRYON_MODEL || 'aitryon',
    },
  });
});

// Alibaba Cloud DashScope Qwen-VL garment recognition
app.post('/api/ai/recognize', async (req, res) => {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  const { imageDataUrl, filename = '' } = req.body || {};
  if (!imageDataUrl || typeof imageDataUrl !== 'string') {
    return res.status(400).json({ error: 'imageDataUrl is required' });
  }
  if (!apiKey) {
    return res.status(503).json({
      configured: false,
      error: 'DASHSCOPE_API_KEY_NOT_SET',
      message: '尚未配置阿里云百炼 DASHSCOPE_API_KEY，当前使用本地智能识别。',
    });
  }

  try {
    const model = process.env.DASHSCOPE_VL_MODEL || 'qwen-vl-plus';
    const prompt = `你是一个专业时尚衣橱整理师。请识别这张衣物图片并返回严格 JSON（不要 markdown 代码块），包含以下字段：
- name: 简洁中文商品名（最多20字，例如“暖驼色羊毛双排扣风衣”）
- category: 必须是 top | bottom | outerwear | dress | shoes | accessory 之一
- subCategory: 具体品类中文（如 针织衫/风衣/西裤/连衣裙/乐福鞋/托特包）
- colorName: 中文颜色名（如 暖驼色/象牙白/深海军蓝/炭灰色/曜石黑/鼠尾草绿/燕麦米/酒红色/丹宁蓝）
- colorHex: 6位十六进制色值（如 #B89572）
- season: 必须是 spring | summer | autumn | winter | all 之一
- styleTag: 必须是 minimalist | business | casual | street | vintage | sporty 之一
- fabric: 面料质感推测（如 精纺羊毛/100%山羊绒/长绒棉/头层牛皮）
- warmth: 1到5的整数（1最轻薄，5最保暖）
- silhouette: 必须是 trench | blazer | sweater | shirt | tee | trousers | jeans | skirt | dress | loafers | sneakers | tote 之一
- aiConfidence: 0.85到0.99之间的小数
参考文件名：${String(filename).slice(0, 60)}`;

    const upstream = await fetch(`${DASHSCOPE_BASE}/compatible-mode/v1/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: imageDataUrl } },
              { type: 'text', text: prompt },
            ],
          },
        ],
        temperature: 0.2,
      }),
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        configured: true,
        error: data?.error?.code || 'DASHSCOPE_ERROR',
        message: data?.error?.message || '阿里云百炼识别调用失败',
      });
    }

    const raw = data?.choices?.[0]?.message?.content || '{}';
    const jsonStr = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(jsonStr);
    return res.json({ configured: true, source: 'dashscope', model, result: parsed });
  } catch (err) {
    return res.status(502).json({
      configured: true,
      error: 'RECOGNIZE_FAILED',
      message: err instanceof Error ? err.message : '识别解析失败',
    });
  }
});

// Alibaba Cloud DashScope AI Virtual Try-On (aitryon / aitryon-plus)
app.post('/api/ai/tryon', async (req, res) => {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      configured: false,
      error: 'DASHSCOPE_API_KEY_NOT_SET',
      message: '尚未配置阿里云百炼 DASHSCOPE_API_KEY，配置后即可生成真实 AI 试穿效果图。',
    });
  }

  const { personImage, topGarmentImage, bottomGarmentImage, resolution = -1 } = req.body || {};
  const personUrl = stageImageUrl(personImage, req);
  const topUrl = stageImageUrl(topGarmentImage, req);
  const bottomUrl = stageImageUrl(bottomGarmentImage, req);

  if (!personUrl) {
    return res.status(400).json({ error: '请先上传一张清晰的人像底图（支持本地上传或 HTTPS 链接）。' });
  }
  if (!topUrl && !bottomUrl) {
    return res.status(400).json({ error: '请至少选择一件带实拍照片的上装/外套或下装单品。' });
  }

  try {
    const model = process.env.DASHSCOPE_TRYON_MODEL || 'aitryon';
    const input = { person_image_url: personUrl };
    if (topUrl) input.top_garment_url = topUrl;
    if (bottomUrl) input.bottom_garment_url = bottomUrl;

    const upstream = await fetch(
      `${DASHSCOPE_BASE}/api/v1/services/aigc/image2image/image-synthesis`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'X-DashScope-Async': 'enable',
        },
        body: JSON.stringify({
          model,
          input,
          parameters: {
            resolution,
            restore_face: true,
          },
        }),
      }
    );

    const data = await upstream.json();
    if (!upstream.ok || !data?.output?.task_id) {
      return res.status(upstream.status || 502).json({
        configured: true,
        error: data?.code || 'TRYON_SUBMIT_FAILED',
        message: data?.message || '阿里云试穿任务提交失败',
      });
    }

    return res.json({
      configured: true,
      provider: 'alibaba-dashscope',
      model,
      taskId: data.output.task_id,
      status: data.output.task_status || 'PENDING',
    });
  } catch (err) {
    return res.status(502).json({
      configured: true,
      error: 'TRYON_ERROR',
      message: err instanceof Error ? err.message : '请求阿里云试穿服务失败',
    });
  }
});

app.get('/api/ai/tryon/:taskId', async (req, res) => {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ configured: false, error: 'DASHSCOPE_API_KEY_NOT_SET' });
  }

  const taskId = String(req.params.taskId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!taskId) return res.status(400).json({ error: 'Invalid taskId' });

  try {
    const upstream = await fetch(`${DASHSCOPE_BASE}/api/v1/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.code || 'TASK_QUERY_FAILED',
        message: data?.message || '查询试穿任务失败',
      });
    }

    const out = data.output || {};
    return res.json({
      taskId,
      status: out.task_status || 'UNKNOWN',
      imageUrl: out.image_url || out.results?.[0]?.url || null,
      message: out.message || null,
    });
  } catch (err) {
    return res.status(502).json({
      error: 'TASK_POLL_ERROR',
      message: err instanceof Error ? err.message : '查询试穿进度失败',
    });
  }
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
