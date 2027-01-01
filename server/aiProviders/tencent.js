import { BaseAIProvider, buildRecognitionPrompt, parseModelJson } from './base.js';

export class TencentCloudProvider extends BaseAIProvider {
  constructor() {
    super({ id: 'tencent', label: '腾讯云 · 混元视觉与 AI 试衣' });
  }

  get baseUrl() {
    return (process.env.TENCENT_HUNYUAN_BASE_URL || 'https://api.hunyuan.cloud.tencent.com/v1').replace(/\/$/, '');
  }

  get apiKey() {
    return process.env.TENCENT_HUNYUAN_API_KEY || '';
  }

  isConfigured() {
    return Boolean(this.apiKey);
  }

  getModels() {
    return {
      recognition: process.env.TENCENT_VL_MODEL || 'hunyuan-vision',
      tryon: process.env.TENCENT_TRYON_MODEL || 'hunyuan-tryon',
    };
  }

  async recognizeGarment({ imageDataUrl, filename }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置腾讯云 TENCENT_HUNYUAN_API_KEY');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const model = this.getModels().recognition;
    const upstream = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: imageDataUrl } },
              { type: 'text', text: buildRecognitionPrompt(filename) },
            ],
          },
        ],
        temperature: 0.2,
      }),
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      const err = new Error(data?.error?.message || '腾讯云混元识别调用失败');
      err.code = data?.error?.code || 'TENCENT_ERROR';
      err.status = upstream.status;
      throw err;
    }

    const parsed = parseModelJson(data?.choices?.[0]?.message?.content);
    return { provider: this.id, model, result: parsed };
  }

  async submitTryOn({ personUrl, topUrl, bottomUrl }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置腾讯云 TENCENT_HUNYUAN_API_KEY（及试衣网关）');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const tryonEndpoint = process.env.TENCENT_TRYON_ENDPOINT;
    if (!tryonEndpoint) {
      const err = new Error('尚未配置腾讯云试衣网关 TENCENT_TRYON_ENDPOINT，请检查环境变量或切换至默认阿里云百炼。');
      err.code = 'TENCENT_TRYON_ENDPOINT_NOT_SET';
      err.status = 503;
      throw err;
    }

    const upstream = await fetch(tryonEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.getModels().tryon,
        ModelImage: personUrl,
        TopGarment: topUrl,
        BottomGarment: bottomUrl,
      }),
    });

    const data = await upstream.json();
    if (!upstream.ok || !data?.JobId) {
      const err = new Error(data?.message || '腾讯云试穿任务提交失败');
      err.code = data?.code || 'TENCENT_TRYON_FAILED';
      err.status = upstream.status || 502;
      throw err;
    }

    return {
      provider: this.id,
      model: this.getModels().tryon,
      taskId: data.JobId,
      status: data.Status || 'PENDING',
    };
  }

  async pollTryOn(taskId) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置腾讯云 TENCENT_HUNYUAN_API_KEY');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const tryonEndpoint = process.env.TENCENT_TRYON_ENDPOINT;
    if (!tryonEndpoint) {
      const err = new Error('尚未配置 TENCENT_TRYON_ENDPOINT');
      err.code = 'TENCENT_TRYON_ENDPOINT_NOT_SET';
      err.status = 503;
      throw err;
    }

    const upstream = await fetch(`${tryonEndpoint.replace(/\/$/, '')}/${taskId}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });
    const data = await upstream.json();
    return {
      provider: this.id,
      taskId,
      status: data?.Status || data?.status || 'UNKNOWN',
      imageUrl: data?.ResultImageUrl || data?.image_url || null,
      message: data?.ErrorMessage || data?.message || null,
    };
  }
}
