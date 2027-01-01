const { DEMO_WARDROBE, DEMO_LOGS, getOffsetDate } = require('./utils/wardrobe.js');
const { getConfiguredEndpoints, probeFastestEndpoint } = require('./utils/cloudSync.js');

const STORAGE_KEYS = {
  items: 'sw_items_v1',
  outfits: 'sw_outfits_v1',
  logs: 'sw_logs_v1',
  prefs: 'sw_prefs_v1',
};

App({
  globalData: {
    // Dynamically populated on launch: custom China ICP node (if set) -> global Cloud Run node
    apiEndpoints: [
      'https://smartwardrobe-ai.cloud.run',
    ],
    apiBaseUrl: 'https://smartwardrobe-ai.cloud.run',
    nodeLatencyMs: null,
    cloudUid: '',
    items: [],
    outfits: [],
    logs: [],
    prefs: {
      city: 'taipei',
      likeCount: 0,
      dislikeCount: 0,
      styleScores: {
        minimalist: 3,
        business: 2,
        casual: 1,
        vintage: 1,
        street: 0,
        sporty: 0,
      },
    },
    weather: {
      cityKey: 'taipei',
      cityName: '台北',
      tempC: 21,
      humidity: 60,
      windKmh: 12,
      label: '多云',
      tag: 'cloudy',
    },
    tryOnSlots: {
      outerwear: 'demo-trench',
      top: 'demo-cashmere',
      bottom: 'demo-trousers',
      shoes: 'demo-loafers',
      accessory: 'demo-tote',
    },
  },

  onLaunch() {
    this.globalData.apiEndpoints = getConfiguredEndpoints();
    this.globalData.apiBaseUrl = this.globalData.apiEndpoints[0];
    this.loadState();
    probeFastestEndpoint((res) => {
      if (res.ok) {
        this.globalData.apiBaseUrl = res.endpoint;
        this.globalData.nodeLatencyMs = res.latencyMs;
      }
      this.fetchWeather(this.globalData.prefs.city);
    });
  },

  loadState() {
    const savedItems = wx.getStorageSync(STORAGE_KEYS.items);
    const savedOutfits = wx.getStorageSync(STORAGE_KEYS.outfits);
    const savedLogs = wx.getStorageSync(STORAGE_KEYS.logs);
    const savedPrefs = wx.getStorageSync(STORAGE_KEYS.prefs);

    this.globalData.items = Array.isArray(savedItems) && savedItems.length ? savedItems : DEMO_WARDROBE.slice();
    this.globalData.outfits = Array.isArray(savedOutfits) ? savedOutfits : [];
    this.globalData.logs = Array.isArray(savedLogs) && savedLogs.length ? savedLogs : DEMO_LOGS.slice();
    if (savedPrefs && typeof savedPrefs === 'object') {
      this.globalData.prefs = Object.assign({}, this.globalData.prefs, savedPrefs);
    }
  },

  saveState() {
    wx.setStorageSync(STORAGE_KEYS.items, this.globalData.items);
    wx.setStorageSync(STORAGE_KEYS.outfits, this.globalData.outfits);
    wx.setStorageSync(STORAGE_KEYS.logs, this.globalData.logs);
    wx.setStorageSync(STORAGE_KEYS.prefs, this.globalData.prefs);
  },

  addItem(item) {
    const newItem = Object.assign({}, item, {
      id: 'item-' + Date.now(),
      wearCount: 0,
      createdAt: new Date().toISOString(),
    });
    this.globalData.items = [newItem, ...this.globalData.items];
    this.saveState();
    return newItem;
  },

  deleteItem(id) {
    this.globalData.items = this.globalData.items.filter((i) => i.id !== id);
    this.saveState();
  },

  saveOutfit(outfit) {
    const entry = {
      id: 'outfit-' + Date.now(),
      title: outfit.title || '今日搭配方案',
      occasion: outfit.occasion || 'commute',
      styleTag: outfit.styleTag || 'minimalist',
      itemIds: outfit.itemIds || [],
      score: outfit.score || 90,
      tempC: this.globalData.weather.tempC,
      createdAt: new Date().toISOString(),
    };
    this.globalData.outfits = [entry, ...this.globalData.outfits];
    this.saveState();
    return entry;
  },

  rateOutfit(styleTag, delta) {
    const prefs = this.globalData.prefs;
    const nextScores = Object.assign({}, prefs.styleScores);
    nextScores[styleTag] = Math.max(-5, Math.min(20, Number(nextScores[styleTag] || 0) + delta));
    this.globalData.prefs = Object.assign({}, prefs, {
      likeCount: Number(prefs.likeCount || 0) + (delta > 0 ? 1 : 0),
      dislikeCount: Number(prefs.dislikeCount || 0) + (delta < 0 ? 1 : 0),
      styleScores: nextScores,
    });
    this.saveState();
  },

  logOutfit({ date, title, itemIds, mood, notes, occasion }) {
    const w = this.globalData.weather;
    const entry = {
      id: 'log-' + Date.now(),
      date: date || getOffsetDate(0),
      outfitTitle: title || '今日 OOTD',
      itemIds: itemIds || [],
      weatherLabel: `${w.label} · ${w.tempC}°C`,
      tempC: w.tempC,
      occasion: occasion || 'commute',
      mood: mood || '从容自信',
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };
    this.globalData.logs = [entry, ...this.globalData.logs];

    // Auto-increment wearCount for worn items
    const idSet = new Set(entry.itemIds);
    this.globalData.items = this.globalData.items.map((item) => {
      if (idSet.has(item.id)) {
        return Object.assign({}, item, { wearCount: Number(item.wearCount || 0) + 1 });
      }
      return item;
    });

    this.saveState();
    return entry;
  },

  fetchWeather(cityKey, cb) {
    const key = cityKey || 'taipei';
    this.globalData.prefs.city = key;
    this.saveState();

    const endpoints =
      Array.isArray(this.globalData.apiEndpoints) && this.globalData.apiEndpoints.length
        ? this.globalData.apiEndpoints
        : [this.globalData.apiBaseUrl];

    const tryEndpoint = (index) => {
      if (index >= endpoints.length) {
        if (typeof cb === 'function') cb(this.globalData.weather);
        return;
      }
      const base = endpoints[index];
      wx.request({
        url: `${base}/api/weather?city=${encodeURIComponent(key)}`,
        method: 'GET',
        timeout: 4500,
        success: (res) => {
          if (res.statusCode === 200 && res.data && typeof res.data.tempC === 'number') {
            this.globalData.weather = res.data;
            this.globalData.apiBaseUrl = base;
            if (typeof cb === 'function') cb(res.data);
          } else {
            tryEndpoint(index + 1);
          }
        },
        fail: () => {
          tryEndpoint(index + 1);
        },
      });
    };

    tryEndpoint(0);
  },
});
