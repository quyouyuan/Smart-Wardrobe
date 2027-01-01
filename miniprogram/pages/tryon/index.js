const app = getApp();
const { CATEGORY_GLYPH, isNeutralHex } = require('../../utils/wardrobe.js');

const SLOTS = [
  { key: 'outerwear', label: '外套' },
  { key: 'top', label: '上装' },
  { key: 'bottom', label: '下装' },
  { key: 'shoes', label: '鞋履' },
  { key: 'accessory', label: '配饰' },
];

Page({
  data: {
    lookTitle: '今日虚拟试穿造型',
    portraitUrl: '',
    slotPanels: [],
    selectedBoard: [],
    harmony: 88,
    totalWarmth: 8,
    posterPath: '',
    aiProviders: [
      { id: 'google', label: 'Google Gemini (默认)' },
      { id: 'alibaba', label: '阿里云百炼' },
      { id: 'volcengine', label: '火山引擎' },
      { id: 'tencent', label: '腾讯云' },
    ],
    selectedProvider: 'google',
  },

  onShow() {
    this.syncView();
  },

  syncView() {
    const items = app.globalData.items;
    const slots = app.globalData.tryOnSlots || {};
    const slotPanels = SLOTS.map((s) => ({
      ...s,
      selectedId: slots[s.key] || '',
      options: items
        .filter((i) => i.category === s.key)
        .map((i) => ({ ...i, glyph: CATEGORY_GLYPH[i.category] || 'ITEM' })),
    })).filter((p) => p.options.length > 0);

    const selectedBoard = SLOTS.map((s) => {
      const found = items.find((i) => i.id === slots[s.key]);
      return {
        key: s.key,
        label: s.label,
        item: found ? { ...found, glyph: CATEGORY_GLYPH[found.category] || 'ITEM' } : null,
      };
    });

    const chosen = selectedBoard.filter((b) => b.item).map((b) => b.item);
    const totalWarmth = chosen.reduce((sum, i) => sum + Number(i.warmth || 2), 0);
    const neutralCount = chosen.filter((i) => isNeutralHex(i.colorHex)).length;
    const harmony = chosen.length ? Math.min(99, 74 + neutralCount * 6 + (chosen.length >= 3 ? 6 : 0)) : 0;

    this.setData({ slotPanels, selectedBoard, totalWarmth, harmony });
  },

  onSelectProvider(e) {
    this.setData({ selectedProvider: e.currentTarget.dataset.id });
  },

  onChoosePortrait() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ portraitUrl: res.tempFiles[0].tempFilePath });
      },
    });
  },

  onPickSlot(e) {
    const { slot, id } = e.currentTarget.dataset;
    app.globalData.tryOnSlots = Object.assign({}, app.globalData.tryOnSlots, {
      [slot]: id,
    });
    this.syncView();
  },

  onRandomize() {
    const items = app.globalData.items;
    const next = {};
    SLOTS.forEach((s) => {
      const pool = items.filter((i) => i.category === s.key);
      next[s.key] = pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
    });
    app.globalData.tryOnSlots = next;
    this.syncView();
  },

  onTitleInput(e) {
    this.setData({ lookTitle: e.detail.value });
  },

  onSaveOutfit() {
    const itemIds = this.data.selectedBoard.filter((b) => b.item).map((b) => b.item.id);
    app.saveOutfit({
      title: this.data.lookTitle || '今日虚拟试穿',
      itemIds,
      score: this.data.harmony,
    });
    wx.showToast({ title: '已保存搭配方案', icon: 'success' });
  },

  onLogToday() {
    const itemIds = this.data.selectedBoard.filter((b) => b.item).map((b) => b.item.id);
    app.logOutfit({
      title: this.data.lookTitle || '今日虚拟试穿',
      itemIds,
    });
    wx.showToast({ title: '已记录今日 OOTD', icon: 'success' });
  },

  onExportPoster() {
    wx.showLoading({ title: '生成海报中...' });
    const query = wx.createSelectorQuery();
    query
      .select('#ootd-poster-canvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res?.[0]?.node;
        if (!canvas) {
          wx.hideLoading();
          wx.showToast({ title: '画布初始化失败', icon: 'none' });
          return;
        }
        const ctx = canvas.getContext('2d');
        const W = 600;
        const H = 820;
        canvas.width = W;
        canvas.height = H;

        // Warm alabaster editorial background
        ctx.fillStyle = '#F7F5F2';
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(32, 32, W - 64, H - 64);

        ctx.fillStyle = '#1A1816';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('Smart Wardrobe', 64, 96);

        ctx.fillStyle = '#9A6F4B';
        ctx.font = '22px sans-serif';
        ctx.fillText(this.data.lookTitle || '今日 OOTD 搭配', 64, 138);

        ctx.fillStyle = '#4A6B59';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(`色彩和谐度 ${this.data.harmony}% · 保暖 ${this.data.totalWarmth}/18`, 64, 182);

        const chosen = this.data.selectedBoard.filter((b) => b.item);
        chosen.forEach((entry, idx) => {
          const y = 230 + idx * 96;
          ctx.fillStyle = entry.item.colorHex || '#B89572';
          ctx.fillRect(64, y, 68, 68);
          ctx.fillStyle = '#1A1816';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(entry.item.name, 152, y + 30);
          ctx.fillStyle = '#68625B';
          ctx.font = '20px sans-serif';
          ctx.fillText(`${entry.label} · ${entry.item.colorName}`, 152, y + 60);
        });

        ctx.fillStyle = '#8A837B';
        ctx.font = '18px sans-serif';
        ctx.fillText('AI 智能衣橱 · smartwardrobe-ai.cloud.run', 64, H - 64);

        wx.canvasToTempFilePath({
          canvas,
          success: (out) => {
            wx.hideLoading();
            this.setData({ posterPath: out.tempFilePath });
            wx.saveImageToPhotosAlbum({
              filePath: out.tempFilePath,
              success: () => wx.showToast({ title: '海报已保存到相册', icon: 'success' }),
              fail: () => wx.previewImage({ urls: [out.tempFilePath] }),
            });
          },
          fail: () => {
            wx.hideLoading();
            wx.showToast({ title: '导出失败', icon: 'none' });
          },
        });
      });
  },

  onShareAppMessage() {
    return {
      title: `${this.data.lookTitle}（和谐度 ${this.data.harmony}%）`,
      path: '/pages/tryon/index',
    };
  },

  onShareTimeline() {
    return {
      title: `Smart Wardrobe · ${this.data.lookTitle}`,
    };
  },
});
