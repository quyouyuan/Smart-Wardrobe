const CUSTOM_NODE_KEY = 'sw_custom_api_endpoint_v1';
const DEFAULT_GLOBAL_NODE = 'https://smartwardrobe-ai.cloud.run';

function normalizeUrl(url) {
  const clean = String(url || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\/[a-zA-Z0-9.-]+(?::[0-9]+)?$/.test(clean)) return '';
  return clean;
}

function getConfiguredEndpoints() {
  const custom = normalizeUrl(wx.getStorageSync(CUSTOM_NODE_KEY));
  const list = [];
  if (custom) list.push(custom);
  if (!list.includes(DEFAULT_GLOBAL_NODE)) list.push(DEFAULT_GLOBAL_NODE);
  return list;
}

function saveCustomEndpoint(url) {
  const clean = normalizeUrl(url);
  if (!clean) {
    wx.removeStorageSync(CUSTOM_NODE_KEY);
    return '';
  }
  wx.setStorageSync(CUSTOM_NODE_KEY, clean);
  return clean;
}

function probeFastestEndpoint(cb) {
  const endpoints = getConfiguredEndpoints();
  let index = 0;

  const next = () => {
    if (index >= endpoints.length) {
      if (typeof cb === 'function') {
        cb({ ok: false, endpoint: DEFAULT_GLOBAL_NODE, latencyMs: null });
      }
      return;
    }
    const candidate = endpoints[index++];
    const start = Date.now();
    wx.request({
      url: `${candidate}/api/health`,
      method: 'GET',
      timeout: 3500,
      success: (res) => {
        if (res.statusCode === 200 && res.data && res.data.status === 'ok') {
          if (typeof cb === 'function') {
            cb({ ok: true, endpoint: candidate, latencyMs: Date.now() - start });
          }
        } else {
          next();
        }
      },
      fail: () => next(),
    });
  };

  next();
}

function wechatCloudLogin(baseUrl, cb) {
  wx.login({
    success: (loginRes) => {
      if (!loginRes.code) {
        if (typeof cb === 'function') cb({ ok: false, message: '未获取到微信登录凭证' });
        return;
      }
      wx.request({
        url: `${baseUrl}/api/wechat/jscode2session`,
        method: 'POST',
        timeout: 6000,
        header: { 'Content-Type': 'application/json' },
        data: { code: loginRes.code },
        success: (res) => {
          if (res.statusCode === 200 && res.data && res.data.uid) {
            if (typeof cb === 'function') {
              cb({ ok: true, uid: res.data.uid, customToken: res.data.customToken });
            }
          } else {
            const msg = (res.data && res.data.message) || '服务端暂未配置微信 AppID/Secret，当前保持本地存储模式。';
            if (typeof cb === 'function') cb({ ok: false, message: msg });
          }
        },
        fail: () => {
          if (typeof cb === 'function') {
            cb({ ok: false, message: '当前网络无法连接云端节点，请配置中国大陆已备案 HTTPS 节点或稍后重试。' });
          }
        },
      });
    },
    fail: () => {
      if (typeof cb === 'function') cb({ ok: false, message: '调用 wx.login 失败' });
    },
  });
}

module.exports = {
  DEFAULT_GLOBAL_NODE,
  getConfiguredEndpoints,
  saveCustomEndpoint,
  probeFastestEndpoint,
  wechatCloudLogin,
};
