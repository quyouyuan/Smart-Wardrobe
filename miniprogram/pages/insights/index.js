const app = getApp();
const { STYLE_LABELS } = require('../../utils/wardrobe.js');

Page({
  data: {
    totalItems: 0,
    totalWears: 0,
    avgCpw: 0,
    feedbackCount: 0,
    styleBars: [],
    topItems: [],
  },

  onShow() {
    const items = app.globalData.items;
    const prefs = app.globalData.prefs;
    const totalWears = items.reduce((s, i) => s + Number(i.wearCount || 0), 0);
    const totalValue = items.reduce((s, i) => s + Number(i.price || 0), 0);
    const avgCpw = totalWears ? Math.round(totalValue / totalWears) : 0;

    const counts = {};
    items.forEach((i) => {
      counts[i.styleTag] = (counts[i.styleTag] || 0) + 1;
    });

    const styleBars = Object.keys(STYLE_LABELS).map((k) => {
      const c = counts[k] || 0;
      const w = Number((prefs.styleScores || {})[k] || 0);
      return {
        key: k,
        label: STYLE_LABELS[k],
        count: c,
        weight: w >= 0 ? `+${w}` : `${w}`,
        pct: Math.min(100, Math.max(8, c * 18 + w * 8)),
        isHigh: w >= 2,
      };
    });

    const topItems = items
      .slice()
      .sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0))
      .slice(0, 5)
      .map((i) => ({
        ...i,
        cpw: i.wearCount ? Math.round((i.price || 0) / i.wearCount) : i.price || 0,
      }));

    this.setData({
      totalItems: items.length,
      totalWears,
      avgCpw,
      feedbackCount: Number(prefs.likeCount || 0) + Number(prefs.dislikeCount || 0),
      styleBars,
      topItems,
    });
  },

  onOpenPrivacy() {
    wx.navigateTo({ url: '/pages/privacy/index' });
  },

  onShareAppMessage() {
    return {
      title: 'Smart Wardrobe · 我的 AI 智能衣橱',
      path: '/pages/wardrobe/index',
    };
  },
});
