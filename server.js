import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { DEFAULT_PROVIDER_ID, getProvider, listProviders } from './server/aiProviders/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseAppletConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

let cachedAdmin = null;
function getAdminServices() {
  if (cachedAdmin) return cachedAdmin;
  const adminApp = getApps().length
    ? getApps()[0]
    : initializeApp({ projectId: firebaseAppletConfig.projectId });
  cachedAdmin = {
    auth: getAdminAuth(adminApp),
    db: getAdminFirestore(adminApp, firebaseAppletConfig.firestoreDatabaseId),
  };
  return cachedAdmin;
}

async function verifyBearerToken(req, res) {
  const authHeader = String(req.get('authorization') || '');
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'UNAUTHENTICATED', message: '缺少 Firebase ID Token (Authorization: Bearer ...)' });
    return null;
  }
  try {
    const { auth } = getAdminServices();
    return await auth.verifyIdToken(match[1]);
  } catch (err) {
    res.status(401).json({
      error: 'INVALID_TOKEN',
      message: err instanceof Error ? err.message : 'Token 校验失败',
    });
    return null;
  }
}

const app = express();
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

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

// Lightweight runtime observability metrics (structured JSON logs ingested by Cloud Logging)
const startedAt = Date.now();
const metrics = {
  requestsTotal: 0,
  apiErrors: 0,
  events: {},
};

const ALLOWED_EVENTS = new Set([
  'page_view',
  'garment_add',
  'garment_edit',
  'recommend_like',
  'tryon_generate',
  'ootd_log',
  'data_export',
  'data_erase',
  'client_error',
]);

app.use((req, res, next) => {
  metrics.requestsTotal += 1;
  const t0 = Date.now();
  res.on('finish', () => {
    if (res.statusCode >= 500) {
      metrics.apiErrors += 1;
    }
    if (req.path.startsWith('/api/') && req.path !== '/api/health') {
      console.log(
        JSON.stringify({
          severity: res.statusCode >= 500 ? 'ERROR' : 'INFO',
          type: 'http_request',
          method: req.method,
          path: req.path,
          status: res.statusCode,
          latencyMs: Date.now() - t0,
        })
      );
    }
  });
  next();
});

// Commercial membership plans & quotas catalog
const MEMBERSHIP_PLANS = [
  {
    id: 'free',
    name: 'Free 基础版',
    nameEn: 'Free',
    priceCny: 0,
    priceUsd: 0,
    billingCycle: 'forever',
    limits: {
      wardrobeItems: 50,
      monthlyAiRecognize: 30,
      monthlyAiTryOn: 5,
    },
    features: [
      '最多管理 50 件衣橱单品',
      '每日实时天气与身型偏好穿搭推荐',
      '每月 30 次 AI 衣物识别与 5 次虚拟试穿体验',
      '穿搭日历月视图、单品图卡与基础成本洞察',
    ],
  },
  {
    id: 'pro',
    name: 'Pro 专业造型版',
    nameEn: 'Pro Atelier',
    priceCny: 29,
    priceUsd: 4.99,
    billingCycle: 'monthly',
    limits: {
      wardrobeItems: -1,
      monthlyAiRecognize: 500,
      monthlyAiTryOn: 80,
    },
    features: [
      '无限衣橱单品容量与换季归档',
      '优先调用高清 AI 虚拟试穿引擎（阿里云百炼 / 火山 / 腾讯）',
      '多城市商旅打包与换季衣橱财务分析',
      '全端数据云同步与优先客服支持',
    ],
    paymentChannels: ['Stripe', 'WeChat Pay'],
  },
];

app.get('/api/plans', (_req, res) => {
  res.json({
    defaultPlan: 'free',
    billingActive: Boolean(process.env.STRIPE_SECRET_KEY || process.env.WECHAT_PAY_MCHID),
    plans: MEMBERSHIP_PLANS,
  });
});

app.post('/api/telemetry/event', (req, res) => {
  const name = String(req.body?.event || '').trim();
  if (!ALLOWED_EVENTS.has(name)) {
    return res.status(400).json({ error: 'INVALID_EVENT' });
  }
  const detail = String(req.body?.detail || '').slice(0, 160);
  metrics.events[name] = (metrics.events[name] || 0) + 1;
  console.log(
    JSON.stringify({
      severity: name === 'client_error' ? 'WARNING' : 'INFO',
      type: 'product_telemetry',
      event: name,
      detail,
      timestamp: new Date().toISOString(),
    })
  );
  return res.status(204).end();
});

// Health check & runtime observability summary
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'smart-wardrobe',
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    requestsTotal: metrics.requestsTotal,
    apiErrors: metrics.apiErrors,
    events: metrics.events,
    timestamp: new Date().toISOString(),
  });
});

// Provider readiness check (never exposes secret values)
app.get('/api/ai/status', (_req, res) => {
  const providers = listProviders();
  const active = getProvider(DEFAULT_PROVIDER_ID);
  res.json({
    defaultProvider: DEFAULT_PROVIDER_ID,
    configured: active.isConfigured(),
    providers,
  });
});

// Unified garment recognition endpoint (defaults to Alibaba DashScope)
app.post('/api/ai/recognize', async (req, res) => {
  const { imageDataUrl, filename = '', provider: providerId } = req.body || {};
  if (!imageDataUrl || typeof imageDataUrl !== 'string') {
    return res.status(400).json({ error: 'imageDataUrl is required' });
  }
  const provider = getProvider(providerId);
  try {
    const out = await provider.recognizeGarment({ imageDataUrl, filename });
    return res.json({ configured: true, source: out.provider, ...out });
  } catch (err) {
    const status = err?.status || 502;
    return res.status(status).json({
      configured: provider.isConfigured(),
      provider: provider.id,
      error: err?.code || 'RECOGNIZE_FAILED',
      message: err instanceof Error ? err.message : '识别失败',
    });
  }
});

// Unified async AI Virtual Try-On endpoint (defaults to Alibaba DashScope aitryon)
app.post('/api/ai/tryon', async (req, res) => {
  const { personImage, topGarmentImage, bottomGarmentImage, resolution = -1, provider: providerId } = req.body || {};
  const provider = getProvider(providerId);

  if (!provider.isConfigured()) {
    return res.status(503).json({
      configured: false,
      provider: provider.id,
      error: 'PROVIDER_KEY_NOT_SET',
      message: `尚未配置「${provider.label}」API 密钥，配置后即可生成真实 AI 试穿效果图。`,
    });
  }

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
    const out = await provider.submitTryOn({ personUrl, topUrl, bottomUrl, resolution });
    return res.json({ configured: true, ...out });
  } catch (err) {
    const status = err?.status || 502;
    return res.status(status).json({
      configured: provider.isConfigured(),
      provider: provider.id,
      error: err?.code || 'TRYON_SUBMIT_FAILED',
      message: err instanceof Error ? err.message : '试穿任务提交失败',
    });
  }
});

app.get('/api/ai/tryon/:taskId', async (req, res) => {
  const provider = getProvider(req.query.provider);
  const taskId = String(req.params.taskId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!taskId) return res.status(400).json({ error: 'Invalid taskId' });

  try {
    const out = await provider.pollTryOn(taskId);
    return res.json(out);
  } catch (err) {
    const status = err?.status || 502;
    return res.status(status).json({
      provider: provider.id,
      error: err?.code || 'TASK_POLL_ERROR',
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

// WeChat Mini Program integration status & code2Session -> Firebase Custom Token bridge
app.get('/api/wechat/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.WECHAT_APPID && process.env.WECHAT_SECRET),
    region: process.env.CLOUD_REGION || 'asia-east1',
    syncSupported: true,
  });
});

app.post('/api/wechat/jscode2session', async (req, res) => {
  const appId = process.env.WECHAT_APPID || '';
  const secret = process.env.WECHAT_SECRET || '';
  const code = String(req.body?.code || '').trim();
  if (!code) {
    return res.status(400).json({ error: 'CODE_REQUIRED', message: '缺少 wx.login 返回的 code' });
  }
  if (!appId || !secret) {
    return res.status(503).json({
      configured: false,
      error: 'WECHAT_CONFIG_NOT_SET',
      message: '服务端尚未配置 WECHAT_APPID / WECHAT_SECRET，小程序当前以本地存储模式运行。',
    });
  }

  try {
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${encodeURIComponent(appId)}&secret=${encodeURIComponent(secret)}&js_code=${encodeURIComponent(code)}&grant_type=authorization_code`;
    const upstream = await fetch(url);
    const data = await upstream.json();
    if (!upstream.ok || data.errcode || !data.openid) {
      return res.status(401).json({
        error: 'WECHAT_LOGIN_FAILED',
        errcode: data.errcode || upstream.status,
        message: data.errmsg || '微信登录凭证校验失败',
      });
    }

    const uid = `wx_${data.openid}`;
    const { auth } = getAdminServices();
    const customToken = await auth.createCustomToken(uid, { provider: 'wechat' });
    return res.json({
      configured: true,
      uid,
      customToken,
    });
  } catch (err) {
    return res.status(502).json({
      error: 'WECHAT_BRIDGE_ERROR',
      message: err instanceof Error ? err.message : '微信登录桥接失败',
    });
  }
});

// Cross-platform cloud sync endpoints (strictly verified via Firebase Admin ID token)
app.get('/api/sync/wardrobe', async (req, res) => {
  const decoded = await verifyBearerToken(req, res);
  if (!decoded) return;
  try {
    const { db } = getAdminServices();
    const [itemsSnap, logsSnap, prefSnap] = await Promise.all([
      db.collection('wardrobeItems').where('ownerId', '==', decoded.uid).limit(200).get(),
      db.collection('outfitLogs').where('ownerId', '==', decoded.uid).limit(100).get(),
      db.collection('userPreferences').doc(decoded.uid).get(),
    ]);
    return res.json({
      uid: decoded.uid,
      items: itemsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      logs: logsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      prefs: prefSnap.exists ? prefSnap.data() : null,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      error: 'SYNC_READ_FAILED',
      message: err instanceof Error ? err.message : '云端拉取失败',
    });
  }
});

app.post('/api/sync/wardrobe', async (req, res) => {
  const decoded = await verifyBearerToken(req, res);
  if (!decoded) return;
  const incomingItems = Array.isArray(req.body?.items) ? req.body.items.slice(0, 100) : [];
  const incomingLogs = Array.isArray(req.body?.logs) ? req.body.logs.slice(0, 60) : [];

  try {
    const { db } = getAdminServices();
    const batch = db.batch();
    const now = new Date().toISOString();
    let written = 0;

    for (const item of incomingItems) {
      if (!item || typeof item.name !== 'string' || !item.name.trim()) continue;
      const rawId = String(item.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || crypto.randomUUID();
      const docId = rawId.startsWith(`${decoded.uid}_`) ? rawId : `${decoded.uid}_${rawId}`;
      const ref = db.collection('wardrobeItems').doc(docId);
      batch.set(
        ref,
        {
          ownerId: decoded.uid,
          name: item.name.trim().slice(0, 80),
          category: /^(top|bottom|outerwear|dress|shoes|accessory)$/.test(item.category) ? item.category : 'top',
          colorName: String(item.colorName || '燕麦米').slice(0, 32),
          colorHex: /^#[0-9a-fA-F]{6}$/.test(item.colorHex) ? item.colorHex : '#D8CFC2',
          season: /^(spring|summer|autumn|winter|all)$/.test(item.season) ? item.season : 'all',
          styleTag: /^(minimalist|business|casual|street|vintage|sporty)$/.test(item.styleTag) ? item.styleTag : 'minimalist',
          fabric: String(item.fabric || '').slice(0, 40),
          warmth: Math.min(5, Math.max(1, Math.round(Number(item.warmth) || 2))),
          wearCount: Math.min(10000, Math.max(0, Math.round(Number(item.wearCount) || 0))),
          price: Math.max(0, Number(item.price) || 0),
          updatedAt: now,
        },
        { merge: true }
      );
      written += 1;
    }

    for (const log of incomingLogs) {
      if (!log || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(String(log.date || ''))) continue;
      const rawId = String(log.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || crypto.randomUUID();
      const docId = rawId.startsWith(`${decoded.uid}_`) ? rawId : `${decoded.uid}_${rawId}`;
      const ref = db.collection('outfitLogs').doc(docId);
      batch.set(
        ref,
        {
          ownerId: decoded.uid,
          date: log.date,
          outfitTitle: String(log.outfitTitle || '今日 OOTD').slice(0, 80),
          itemIds: Array.isArray(log.itemIds) ? log.itemIds.slice(0, 12) : [],
          weatherLabel: String(log.weatherLabel || '').slice(0, 40),
          mood: String(log.mood || '').slice(0, 24),
          notes: String(log.notes || '').slice(0, 300),
        },
        { merge: true }
      );
      written += 1;
    }

    if (written > 0) {
      await batch.commit();
    }
    return res.json({ uid: decoded.uid, written, syncedAt: now });
  } catch (err) {
    return res.status(500).json({
      error: 'SYNC_WRITE_FAILED',
      message: err instanceof Error ? err.message : '云端同步写入失败',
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
