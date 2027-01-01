const app = getApp();
const { STYLE_LABELS } = require('../../utils/wardrobe.js');
const {
  getConfiguredEndpoints,
  saveCustomEndpoint,
  probeFastestEndpoint,
  wechatCloudLogin,
} = require('../../utils/cloudSync.js');

Page({
  data: {
    totalItems: 0,
    totalWears: 0,
    avgCpw: 0,
    feedbackCount: 0,
    styleBars: [],
    topItems: [],
    activeNode: '',
    nodeLatency: '',
    customNodeInput: '',
    cloudStatus: '本地存储模式',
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

    const endpoints = getConfiguredEndpoints();
    this.setData({
      totalItems: items.length,
      totalWears,
      avgCpw,
      feedbackCount: Number(prefs.likeCount || 0) + Number(prefs.dislikeCount || 0),
      styleBars,
      topItems,
      activeNode: app.globalData.apiBaseUrl,
      nodeLatency: app.globalData.nodeLatencyMs ? `${app.globalData.nodeLatencyMs}ms` : '未测速',
      customNodeInput: endpoints.length > 1 ? endpoints[0] : '',
      cloudStatus: app.globalData.cloudUid ? `已绑定 (${app.globalData.cloudUid.slice(0, 10)}...)` : '本地存储模式',
    });
  },

  onCustomNodeInput(e) {
    this.setData({ customNodeInput: e.detail.value });
  },

  onSaveCustomNode() {
    const saved = saveCustomEndpoint(this.data.customNodeInput);
    app.globalData.apiEndpoints = getConfiguredEndpoints();
    app.globalData.apiBaseUrl = app.globalData.apiEndpoints[0];
    this.setData({ activeNode: app.globalData.apiBaseUrl });
    wx.showToast({
      title: saved ? '已保存大陆备案节点' : '已恢复默认海外节点',
      icon: 'success',
    });
  },

  onProbeNode() {
    wx.showLoading({ title: '测速中...' });
    probeFastestEndpoint((res) => {
      wx.hideLoading();
      if (res.ok) {
        app.globalData.apiBaseUrl = res.endpoint;
        app.globalData.nodeLatencyMs = res.latencyMs;
        this.setData({ activeNode: res.endpoint, nodeLatency: `${res.latencyMs}ms` });
        wx.showToast({ title: `连接成功 ${res.latencyMs}ms`, icon: 'success' });
      } else {
        wx.showToast({ title: '节点暂不可达', icon: 'none' });
      }
    });
  },

  onWeChatSync() {
    wx.showLoading({ title: '连接云端中...' });
    wechatCloudLogin(app.globalData.apiBaseUrl, (res) => {
      wx.hideLoading();
      if (res.ok) {
        app.globalData.cloudUid = res.uid;
        this.setData({ cloudStatus: `已绑定 (${res.uid.slice(0, 10)}...)` });
        wx.showToast({ title: '微信云端鉴权成功', icon: 'success' });
      } else {
        wx.showModal({
          title: '云端同步提示',
          content: res.message,
          showCancel: false,
        });
      }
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
