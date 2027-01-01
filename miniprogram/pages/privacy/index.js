const PRIVACY_KEY = 'sw_privacy_agreed_v1';

Page({
  data: {
    agreed: false,
    updatedAt: '2027-01-01',
  },

  onShow() {
    this.setData({ agreed: Boolean(wx.getStorageSync(PRIVACY_KEY)) });
  },

  onAgree() {
    wx.setStorageSync(PRIVACY_KEY, true);
    this.setData({ agreed: true });
    wx.showToast({ title: '已同意隐私保护指引', icon: 'success' });
    setTimeout(() => {
      wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/wardrobe/index' }) });
    }, 600);
  },

  onRevoke() {
    wx.removeStorageSync(PRIVACY_KEY);
    this.setData({ agreed: false });
    wx.showToast({ title: '已撤回授权', icon: 'none' });
  },
});
