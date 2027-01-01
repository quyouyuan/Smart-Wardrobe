import { BaseAIProvider, buildRecognitionPrompt, parseModelJson } from './base.js';

export class VolcengineProvider extends BaseAIProvider {
  constructor() {
    super({ id: 'volcengine', label: '火山引擎 · 豆包视觉与 AI 试衣' });
  }

  get baseUrl() {
    return (process.env.VOLC_ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/$/, '');
  }

  get apiKey() {
    return process.env.VOLC_ARK_API_KEY || '';
  }

  isConfigured() {
    return Boolean(this.apiKey);
  }

  getModels() {
    return {
      recognition: process.env.VOLC_VL_MODEL || 'doubao-1-5-vision-pro-32k',
      tryon: process.env.VOLC_TRYON_MODEL || 'dressing_diffusion',
    };
  }

  async recognizeGarment({ imageDataUrl, filename }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置火山引擎 VOLC_ARK_API_KEY');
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
      const err = new Error(data?.error?.message || '火山引擎识别调用失败');
      err.code = data?.error?.code || 'VOLC_ERROR';
      err.status = upstream.status;
      throw err;
    }

    const parsed = parseModelJson(data?.choices?.[0]?.message?.content);
    return { provider: this.id, model, result: parsed };
  }

  async submitTryOn({ personUrl, topUrl, bottomUrl }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置火山引擎 VOLC_ARK_API_KEY（及虚拟试衣端点）');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const tryonEndpoint = process.env.VOLC_TRYON_ENDPOINT;
    if (!tryonEndpoint) {
      const err = new Error('尚未配置火山引擎试衣网关 VOLC_TRYON_ENDPOINT，请检查环境变量或切换至默认阿里云百炼。');
      err.code = 'VOLC_TRYON_ENDPOINT_NOT_SET';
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
        model_image_url: personUrl,
        garment_images: [topUrl, bottomUrl].filter(Boolean),
      }),
    });

    const data = await upstream.json();
    if (!upstream.ok || !data?.task_id) {
      const err = new Error(data?.message || '火山引擎试穿任务提交失败');
      err.code = data?.code || 'VOLC_TRYON_FAILED';
      err.status = upstream.status || 502;
      throw err;
    }

    return {
      provider: this.id,
      model: this.getModels().tryon,
      taskId: data.task_id,
      status: data.status || 'PENDING',
    };
  }

  async pollTryOn(taskId) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置火山引擎 VOLC_ARK_API_KEY');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const tryonEndpoint = process.env.VOLC_TRYON_ENDPOINT;
    if (!tryonEndpoint) {
      const err = new Error('尚未配置 VOLC_TRYON_ENDPOINT');
      err.code = 'VOLC_TRYON_ENDPOINT_NOT_SET';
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
      status: data?.status || 'UNKNOWN',
      imageUrl: data?.image_url || null,
      message: data?.message || null,
    };
  }
}
