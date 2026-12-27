const app = getApp();
const { getOffsetDate } = require('../../utils/wardrobe.js');

const MOODS = ['从容自信', '清爽利落', '温柔优雅', '松弛舒适'];

Page({
  data: {
    days: [],
    selectedDate: getOffsetDate(0),
    selectedLogs: [],
    favorites: [],
    moods: MOODS,
    moodIndex: 0,
    noteText: '',
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const logs = app.globalData.logs;
    const days = [];
    for (let i = -6; i <= 7; i++) {
      const dateStr = getOffsetDate(i);
      const d = new Date(`${dateStr}T00:00:00`);
      const dayLogs = logs.filter((l) => l.date === dateStr);
      days.push({
        dateStr,
        dayNum: d.getDate(),
        weekday: ['日', '一', '二', '三', '四', '五', '六'][d.getDay()],
        count: dayLogs.length,
        preview: dayLogs[0] ? dayLogs[0].outfitTitle.slice(0, 5) : '',
      });
    }
    const selectedLogs = logs.filter((l) => l.date === this.data.selectedDate);
    this.setData({ days, selectedLogs, favorites: app.globalData.outfits });
  },

  onSelectDay(e) {
    const dateStr = e.currentTarget.dataset.date;
    this.setData({ selectedDate: dateStr }, () => this.refresh());
  },

  onMoodChange(e) {
    this.setData({ moodIndex: Number(e.detail.value) });
  },

  onNoteInput(e) {
    this.setData({ noteText: e.detail.value });
  },

  onLogCurrent() {
    const slots = app.globalData.tryOnSlots || {};
    const itemIds = Object.keys(slots).map((k) => slots[k]).filter(Boolean);
    app.logOutfit({
      date: this.data.selectedDate,
      title: `${app.globalData.weather.cityName}日常搭配`,
      itemIds,
      mood: MOODS[this.data.moodIndex],
      notes: this.data.noteText,
    });
    this.setData({ noteText: '' });
    this.refresh();
    wx.showToast({ title: '已记录穿搭日记', icon: 'success' });
  },

  onApplyFav(e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const fav = this.data.favorites[idx];
    app.logOutfit({
      date: this.data.selectedDate,
      title: fav.title,
      itemIds: fav.itemIds,
      mood: MOODS[this.data.moodIndex],
    });
    this.refresh();
    wx.showToast({ title: '已安排到该日期', icon: 'success' });
  },
});
