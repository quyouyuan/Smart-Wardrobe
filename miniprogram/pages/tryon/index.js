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
});
