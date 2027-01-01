import { BaseAIProvider, buildRecognitionPrompt, parseModelJson } from './base.js';

export class AlibabaDashScopeProvider extends BaseAIProvider {
  constructor() {
    super({ id: 'alibaba', label: '阿里云百炼 · 通义 AI 试衣 (aitryon)' });
  }

  get baseUrl() {
    return (process.env.DASHSCOPE_BASE_URL || 'https://dashscope.aliyuncs.com').replace(/\/$/, '');
  }

  get apiKey() {
    return process.env.DASHSCOPE_API_KEY || '';
  }

  isConfigured() {
    return Boolean(this.apiKey);
  }

  getModels() {
    return {
      recognition: process.env.DASHSCOPE_VL_MODEL || 'qwen-vl-plus',
      tryon: process.env.DASHSCOPE_TRYON_MODEL || 'aitryon',
    };
  }

  async recognizeGarment({ imageDataUrl, filename }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置阿里云百炼 DASHSCOPE_API_KEY');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const model = this.getModels().recognition;
    const upstream = await fetch(`${this.baseUrl}/compatible-mode/v1/chat/completions`, {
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
      const err = new Error(data?.error?.message || '阿里云百炼识别调用失败');
      err.code = data?.error?.code || 'DASHSCOPE_ERROR';
      err.status = upstream.status;
      throw err;
    }

    const parsed = parseModelJson(data?.choices?.[0]?.message?.content);
    return { provider: this.id, model, result: parsed };
  }

  async submitTryOn({ personUrl, topUrl, bottomUrl, resolution = -1 }) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置阿里云百炼 DASHSCOPE_API_KEY');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const model = this.getModels().tryon;
    const input = { person_image_url: personUrl };
    if (topUrl) input.top_garment_url = topUrl;
    if (bottomUrl) input.bottom_garment_url = bottomUrl;

    const upstream = await fetch(
      `${this.baseUrl}/api/v1/services/aigc/image2image/image-synthesis`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'X-DashScope-Async': 'enable',
        },
        body: JSON.stringify({
          model,
          input,
          parameters: { resolution, restore_face: true },
        }),
      }
    );

    const data = await upstream.json();
    if (!upstream.ok || !data?.output?.task_id) {
      const err = new Error(data?.message || '阿里云百炼试穿任务提交失败');
      err.code = data?.code || 'TRYON_SUBMIT_FAILED';
      err.status = upstream.status || 502;
      throw err;
    }

    return {
      provider: this.id,
      model,
      taskId: data.output.task_id,
      status: data.output.task_status || 'PENDING',
    };
  }

  async pollTryOn(taskId) {
    if (!this.isConfigured()) {
      const err = new Error('尚未配置阿里云百炼 DASHSCOPE_API_KEY');
      err.code = 'PROVIDER_KEY_NOT_SET';
      err.status = 503;
      throw err;
    }

    const upstream = await fetch(`${this.baseUrl}/api/v1/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      const err = new Error(data?.message || '查询阿里云试穿任务失败');
      err.code = data?.code || 'TASK_QUERY_FAILED';
      err.status = upstream.status;
      throw err;
    }

    const out = data.output || {};
    return {
      provider: this.id,
      taskId,
      status: out.task_status || 'UNKNOWN',
      imageUrl: out.image_url || out.results?.[0]?.url || null,
      message: out.message || null,
    };
  }
}
