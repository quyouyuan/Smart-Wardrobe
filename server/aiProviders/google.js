import crypto from 'node:crypto';
import { BaseAIProvider, buildRecognitionPrompt, parseModelJson } from './base.js';

// In-memory store for completed Google try-on results so pollTryOn fits the same async contract
const googleJobs = new Map();

function pruneGoogleJobs() {
  const now = Date.now();
  for (const [k, v] of googleJobs.entries()) {
    if (now - v.createdAt > 30 * 60 * 1000) googleJobs.delete(k);
  }
  while (googleJobs.size > 40) {
    const oldest = googleJobs.keys().next().value;
    if (!oldest) break;
    googleJobs.delete(oldest);
  }
}

function parseDataUrl(dataUrl) {
  const m = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  return {
    mimeType: m[1] === 'image/jpg' ? 'image/jpeg' : m[1],
    data: m[2],
  };
}

async function resolveInlinePart(urlOrDataUrl) {
  if (!urlOrDataUrl) return null;
  const parsed = parseDataUrl(urlOrDataUrl);
  if (parsed) return { inlineData: parsed };
  if (/^https?:\/\//.test(urlOrDataUrl)) {
    const r = await fetch(urlOrDataUrl);
    if (!r.ok) return null;
    const ct = (r.headers.get('content-type') || 'image/jpeg').split(';')[0];
    const buf = Buffer.from(await r.arrayBuffer());
    return { inlineData: { mimeType: ct, data: buf.toString('base64') } };
  }
  return null;
}

export class GoogleGeminiProvider extends BaseAIProvider {
  constructor() {
    super({ id: 'google', label: 'Google Gemini · 多模态识别与试穿' });
  }

  get apiKey() {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || '';
  }

  get baseUrl() {
    return (process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com').replace(/\/$/, '');
  }

  isConfigured() {
    return Boolean(this.apiKey);
  }

  getModels() {
    return {
      recognition: process.env.GEMINI_VL_MODEL || 'gemini-3.5-flash',
      tryon: process.env.GEMINI_TRYON_MODEL || 'gemini-3.1-flash-image',
    };
  }

  async recognizeGarment({ imageDataUrl, filename }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置 Google GEMINI_API_KEY，请在环境变量或安全卡片中填入 Google AI Studio 密钥。');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const part = await resolveInlinePart(imageDataUrl);
    if (!part) {
      const err = new Error('不支持的图片格式，请上传 JPG / PNG / WebP 图片。');
      err.code = 'INVALID_IMAGE';
      err.status = 400;
      throw err;
    }

    const primaryModel = this.getModels().recognition;
    const candidateModels =
      primaryModel === 'gemini-3.5-flash'
        ? ['gemini-3.5-flash', 'gemini-3.5-flash-lite']
        : [primaryModel];

    let lastErr = null;
    for (const model of candidateModels) {
      const upstream = await fetch(
        `${this.baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': this.apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  part,
                  { text: buildRecognitionPrompt(filename) },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      const data = await upstream.json();
      if (upstream.ok) {
        const rawText =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || '')
            .join('') || '{}';
        const parsed = parseModelJson(rawText);
        return { provider: this.id, model, result: parsed };
      }

      const err = new Error(data?.error?.message || 'Google Gemini 识别调用失败');
      err.code = data?.error?.status || 'GEMINI_ERROR';
      err.status = upstream.status;
      lastErr = err;
      // Retry on fallback model only for transient demand / rate limits
      if (upstream.status !== 429 && upstream.status !== 503) {
        throw err;
      }
    }

    throw lastErr;
  }

  async submitTryOn({ personUrl, topUrl, bottomUrl }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置 Google GEMINI_API_KEY，配置后即可默认使用 Google Gemini 生成虚拟试穿效果图。');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const model = this.getModels().tryon;
    const parts = [
      {
        text: 'Create a realistic, high-fashion studio virtual try-on photograph. Dress the person from the first image naturally in the provided garment(s), preserving the person face, pose, body proportions, lighting, and realistic fabric folds. Output only the resulting image.',
      },
    ];

    const personPart = await resolveInlinePart(personUrl);
    if (personPart) parts.push(personPart);
    const topPart = await resolveInlinePart(topUrl);
    if (topPart) parts.push(topPart);
    const bottomPart = await resolveInlinePart(bottomUrl);
    if (bottomPart) parts.push(bottomPart);

    const upstream = await fetch(
      `${this.baseUrl}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            responseModalities: ['IMAGE', 'TEXT'],
          },
        }),
      }
    );

    const data = await upstream.json();
    if (!upstream.ok) {
      const rawMsg = data?.error?.message || 'Google Gemini 试穿生成失败';
      const isFreeTierImageLimitZero =
        upstream.status === 429 &&
        /free_tier/i.test(rawMsg) &&
        /limit:\s*0/i.test(rawMsg);
      const err = new Error(
        isFreeTierImageLimitZero
          ? `当前 Google Gemini API Key 处于免费版，图像生成模型（${model}）的免费配额为 0。请在 Google AI Studio 为该密钥绑定计费，或切换至已配置密钥的其他试穿引擎。`
          : rawMsg
      );
      err.code = isFreeTierImageLimitZero
        ? 'GEMINI_IMAGE_BILLING_REQUIRED'
        : data?.error?.status || 'GEMINI_TRYON_FAILED';
      err.status = upstream.status || 502;
      throw err;
    }

    const imgPart = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!imgPart) {
      const err = new Error('Google Gemini 未返回图像数据，请确认所选模型支持图像生成。');
      err.code = 'GEMINI_NO_IMAGE';
      err.status = 502;
      throw err;
    }

    pruneGoogleJobs();
    const taskId = `gemini_${crypto.randomBytes(10).toString('hex')}`;
    const resultUrl = `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
    googleJobs.set(taskId, {
      status: 'SUCCEEDED',
      imageUrl: resultUrl,
      message: null,
      createdAt: Date.now(),
    });

    return {
      provider: this.id,
      model,
      taskId,
      status: 'SUCCEEDED',
      imageUrl: resultUrl,
    };
  }

  async pollTryOn(taskId) {
    pruneGoogleJobs();
    const job = googleJobs.get(taskId);
    if (!job) {
      return {
        provider: this.id,
        taskId,
        status: 'FAILED',
        imageUrl: null,
        message: '任务已过期或不存在',
      };
    }
    return {
      provider: this.id,
      taskId,
      status: job.status,
      imageUrl: job.imageUrl,
      message: job.message,
    };
  }
}
