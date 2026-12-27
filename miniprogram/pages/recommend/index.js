const app = getApp();
const {
  CITIES,
  OCCASION_LABELS,
  STYLE_LABELS,
  CATEGORY_GLYPH,
  generateRecommendations,
} = require('../../utils/wardrobe.js');

Page({
  data: {
    cities: CITIES,
    cityIndex: 0,
    weather: app.globalData.weather,
    occasions: Object.keys(OCCASION_LABELS).map((k) => ({ key: k, label: OCCASION_LABELS[k] })),
    activeOccasion: 'commute',
    styles: [{ key: 'all', label: '全部风格' }].concat(
      Object.keys(STYLE_LABELS).map((k) => ({ key: k, label: STYLE_LABELS[k] }))
    ),
    activeStyle: 'all',
    outfits: [],
  },

  onShow() {
    const idx = Math.max(0, CITIES.findIndex((c) => c.key === app.globalData.prefs.city));
    this.setData({ weather: app.globalData.weather, cityIndex: idx }, () => this.rebuild());
  },

  onCityChange(e) {
    const idx = Number(e.detail.value);
    const key = CITIES[idx].key;
    this.setData({ cityIndex: idx });
    app.fetchWeather(key, (w) => {
      this.setData({ weather: w }, () => this.rebuild());
    });
  },

  onSelectOccasion(e) {
    this.setData({ activeOccasion: e.currentTarget.dataset.key }, () => this.rebuild());
  },

  onSelectStyle(e) {
    this.setData({ activeStyle: e.currentTarget.dataset.key }, () => this.rebuild());
  },

  rebuild() {
    const list = generateRecommendations(app.globalData.items, {
      tempC: this.data.weather.tempC,
      occasion: this.data.activeOccasion,
      styleFilter: this.data.activeStyle,
      styleScores: app.globalData.prefs.styleScores,
    }).map((o) => ({
      ...o,
      items: o.items.map((i) => ({ ...i, glyph: CATEGORY_GLYPH[i.category] || 'ITEM' })),
    }));
    this.setData({ outfits: list });
  },

  onLike(e) {
    const tag = e.currentTarget.dataset.style;
    app.rateOutfit(tag, 1);
    wx.showToast({ title: '已提升该风格权重', icon: 'success' });
    this.rebuild();
  },

  onDislike(e) {
    const tag = e.currentTarget.dataset.style;
    app.rateOutfit(tag, -1);
    wx.showToast({ title: '已降低此类推荐', icon: 'none' });
    this.rebuild();
  },

  onSaveFavorite(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const outfit = this.data.outfits[idx];
    app.saveOutfit(outfit);
    wx.showToast({ title: '已收藏搭配', icon: 'success' });
  },

  onTryOn(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const outfit = this.data.outfits[idx];
    const next = { outerwear: null, top: null, bottom: null, shoes: null, accessory: null };
    outfit.items.forEach((i) => {
      if (next[i.category] !== undefined) next[i.category] = i.id;
    });
    app.globalData.tryOnSlots = next;
    wx.switchTab({ url: '/pages/tryon/index' });
  },

  onLogToday(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const outfit = this.data.outfits[idx];
    app.logOutfit({
      title: outfit.title,
      itemIds: outfit.itemIds,
      occasion: this.data.activeOccasion,
    });
    wx.showToast({ title: '已记录今日穿搭', icon: 'success' });
  },
});
