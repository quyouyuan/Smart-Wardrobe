/**
 * Unified AI Provider interface contract for Smart Wardrobe.
 * Every provider adapter (Alibaba DashScope, Volcengine, Tencent Cloud)
 * implements the same interface so the server and frontend can switch providers seamlessly.
 */
export class BaseAIProvider {
  constructor({ id, label }) {
    this.id = id;
    this.label = label;
  }

  isConfigured() {
    return false;
  }

  getModels() {
    return { recognition: '', tryon: '' };
  }

  getStatus() {
    return {
      id: this.id,
      label: this.label,
      configured: this.isConfigured(),
      models: this.getModels(),
    };
  }

  // eslint-disable-next-line no-unused-vars
  async recognizeGarment({ imageDataUrl, filename }) {
    throw new Error(`${this.id}: recognizeGarment not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  async submitTryOn({ personUrl, topUrl, bottomUrl, resolution }) {
    throw new Error(`${this.id}: submitTryOn not implemented`);
  }

  // eslint-disable-next-line no-unused-vars
  async pollTryOn(taskId) {
    throw new Error(`${this.id}: pollTryOn not implemented`);
  }
}

export function buildRecognitionPrompt(filename = '') {
  return `你是一个专业时尚衣橱整理师。请识别这张衣物图片并返回严格 JSON（不要 markdown 代码块），包含以下字段：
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
}

export function parseModelJson(raw) {
  const cleaned = String(raw || '{}')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}
