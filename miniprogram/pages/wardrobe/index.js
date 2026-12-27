const app = getApp();
const {
  CATEGORY_LABELS,
  CATEGORY_GLYPH,
  SEASON_LABELS,
  STYLE_LABELS,
  COLOR_PALETTE,
} = require('../../utils/wardrobe.js');

Page({
  data: {
    categories: Object.keys(CATEGORY_LABELS).map((k) => ({ key: k, label: CATEGORY_LABELS[k] })),
    activeCategory: 'all',
    searchText: '',
    items: [],
    showModal: false,
    colorPalette: COLOR_PALETTE,
    styleOptions: Object.keys(STYLE_LABELS).map((k) => ({ key: k, label: STYLE_LABELS[k] })),
    catOptions: Object.keys(CATEGORY_LABELS).filter((k) => k !== 'all').map((k) => ({ key: k, label: CATEGORY_LABELS[k] })),
    seasonOptions: Object.keys(SEASON_LABELS).map((k) => ({ key: k, label: SEASON_LABELS[k] })),
    form: {
      name: '',
      category: 'top',
      catIndex: 1,
      season: 'autumn',
      seasonIndex: 3,
      styleTag: 'minimalist',
      styleIndex: 0,
      colorName: '暖驼色',
      colorHex: '#B89572',
      fabric: '精纺羊毛混纺',
      warmth: 3,
      price: 680,
      imageUrl: '',
    },
  },

  onShow() {
    this.refreshList();
  },

  refreshList() {
    const { activeCategory, searchText } = this.data;
    const q = (searchText || '').trim().toLowerCase();
    const decorated = app.globalData.items
      .filter((item) => {
        const catOk = activeCategory === 'all' || item.category === activeCategory;
        const textOk =
          !q ||
          item.name.toLowerCase().includes(q) ||
          (item.colorName || '').toLowerCase().includes(q) ||
          (item.fabric || '').toLowerCase().includes(q);
        return catOk && textOk;
      })
      .map((item) => ({
        ...item,
        glyph: CATEGORY_GLYPH[item.category] || 'ITEM',
        seasonLabel: SEASON_LABELS[item.season] || '四季',
        styleLabel: STYLE_LABELS[item.styleTag] || '极简质感',
      }));
    this.setData({ items: decorated, totalCount: app.globalData.items.length });
  },

  onSelectCategory(e) {
    this.setData({ activeCategory: e.currentTarget.dataset.key }, () => this.refreshList());
  },

  onSearchInput(e) {
    this.setData({ searchText: e.detail.value }, () => this.refreshList());
  },

  openAddModal() {
    this.setData({ showModal: true });
  },

  closeAddModal() {
    this.setData({ showModal: false });
  },

  onChoosePhoto() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.setData({
          'form.imageUrl': tempFilePath,
          'form.name': this.data.form.name || '新识别时尚单品',
        });
        wx.showToast({ title: '已导入照片', icon: 'success' });
      },
    });
  },

  onFormInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onCatChange(e) {
    const idx = Number(e.detail.value);
    this.setData({
      'form.catIndex': idx,
      'form.category': this.data.catOptions[idx].key,
    });
  },

  onSeasonChange(e) {
    const idx = Number(e.detail.value);
    this.setData({
      'form.seasonIndex': idx,
      'form.season': this.data.seasonOptions[idx].key,
    });
  },

  onStyleChange(e) {
    const idx = Number(e.detail.value);
    this.setData({
      'form.styleIndex': idx,
      'form.styleTag': this.data.styleOptions[idx].key,
    });
  },

  onPickColor(e) {
    const { hex, name } = e.currentTarget.dataset;
    this.setData({ 'form.colorHex': hex, 'form.colorName': name });
  },

  onWarmthChange(e) {
    this.setData({ 'form.warmth': Number(e.detail.value) });
  },

  onSaveItem() {
    const f = this.data.form;
    if (!f.name.trim()) {
      wx.showToast({ title: '请填写单品名称', icon: 'none' });
      return;
    }
    app.addItem({
      name: f.name.trim(),
      category: f.category,
      colorName: f.colorName,
      colorHex: f.colorHex,
      season: f.season,
      styleTag: f.styleTag,
      fabric: f.fabric || '天然混纺',
      warmth: f.warmth,
      price: Number(f.price) || 0,
      imageUrl: f.imageUrl || '',
    });
    this.setData({
      showModal: false,
      'form.name': '',
      'form.imageUrl': '',
    });
    this.refreshList();
    wx.showToast({ title: '已加入衣橱', icon: 'success' });
  },

  onLongPressItem(e) {
    const { id, name } = e.currentTarget.dataset;
    wx.showModal({
      title: '移除单品',
      content: `确定从衣橱中移除「${name}」吗？`,
      confirmColor: '#9e3f3a',
      success: (res) => {
        if (res.confirm) {
          app.deleteItem(id);
          this.refreshList();
          wx.showToast({ title: '已移除', icon: 'success' });
        }
      },
    });
  },
});
