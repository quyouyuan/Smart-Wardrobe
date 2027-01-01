export const LOCALES = [
  { code: 'zh-CN', label: '简体中文', short: '简', defaultCurrency: 'CNY', defaultTempUnit: 'C' },
  { code: 'zh-TW', label: '繁體中文', short: '繁', defaultCurrency: 'TWD', defaultTempUnit: 'C' },
  { code: 'en', label: 'English', short: 'EN', defaultCurrency: 'USD', defaultTempUnit: 'F' },
];

export const CURRENCIES = [
  { code: 'CNY', symbol: '¥', rateFromCny: 1, label: 'CNY ¥' },
  { code: 'TWD', symbol: 'NT$', rateFromCny: 4.45, label: 'TWD NT$' },
  { code: 'USD', symbol: '$', rateFromCny: 0.14, label: 'USD $' },
  { code: 'EUR', symbol: '€', rateFromCny: 0.13, label: 'EUR €' },
];

export function formatTemp(tempC, unit = 'C') {
  const c = Number(tempC ?? 20);
  if (unit === 'F') {
    return `${Math.round((c * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(c)}°C`;
}

export function formatTempNumber(tempC, unit = 'C') {
  const c = Number(tempC ?? 20);
  return unit === 'F' ? Math.round((c * 9) / 5 + 32) : Math.round(c);
}

export function formatPrice(amountCny, currencyCode = 'CNY') {
  const cfg = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const converted = Math.round((Number(amountCny) || 0) * cfg.rateFromCny);
  return `${cfg.symbol}${converted}`;
}

export const TRANSLATIONS = {
  'zh-CN': {
    nav: {
      wardrobe: '智能衣橱',
      recommend: '穿搭推荐',
      tryon: '虚拟试穿',
      calendar: '穿搭日历',
      insights: '偏好洞察',
    },
    auth: {
      signIn: 'Google 登录',
      signedInFallback: '已登录',
      signInSave: '登录保存',
      importDemo: '一键导入精选示例',
      demoTitle: '当前为精选示例衣橱',
      demoDesc: '登录 Google 账号后即可永久保存你的衣物、穿搭收藏与每日 OOTD 日记。',
      emptyCloudTitle: '你的云端衣橱还是空的',
      emptyCloudDesc: '你可以直接上传衣物照片识别录入，或一键导入 12 件极简基础款开始体验。',
    },
    wardrobe: {
      title: '我的智能衣橱',
      desc: (visible, archived) =>
        `共收录 ${visible} 件在用单品${archived > 0 ? `（另有 ${archived} 件已归档）` : ''}。点击任意单品可查看详情、编辑属性或归档收纳。`,
      addBtn: 'AI 识别录入单品',
      searchPlaceholder: '搜索名称、颜色、面料或尺码...',
      archivedPill: (n) => `已归档 (${n})`,
      archivedBadge: '已归档',
      warmth: (w) => `保暖 ${w}/5`,
      worn: (n) => `已穿 ${n} 次`,
      emptyArchived: '暂无已归档的闲置单品。',
      emptyFiltered: '当前筛选条件下没有匹配的单品。',
    },
    recommend: {
      title: '天气与偏好穿搭推荐',
      desc: '综合当前气温、色彩和谐度、场合需求以及你的历史点赞偏好，为你生成高匹配度穿搭方案。',
      occasionLabel: '场合：',
      styleLabel: '风格：',
      allStyles: '全部风格',
      matchScore: (s) => `匹配 ${s}%`,
      tryOnBtn: '去试穿',
      logTodayBtn: '设为今日穿搭',
      humidity: (h) => `湿度 ${h}%`,
      wind: (w) => `风速 ${w} km/h`,
    },
    tryon: {
      title: 'AI 虚拟试穿工作室',
      desc: '支持自由叠穿不同品类单品，实时查看色彩和谐度与保暖指数，也可上传人像照片预览搭配效果。',
    },
    calendar: {
      title: '穿搭日程与每日 OOTD',
      desc: '支持完整月视图与一周预览，规划未来穿搭、编辑或删除历史 OOTD 记录，自动累计穿着频次。',
    },
    insights: {
      title: '偏好学习与衣橱洞察',
      desc: '基于你的点赞反馈、穿搭记录与穿着成本分析，持续进化你的专属 AI 造型模型。',
      totalItems: '衣橱单品总数',
      totalWears: '累计穿着次数',
      avgCpw: '平均单次成本',
      feedbackCount: '已学习偏好反馈',
      styleDist: '风格偏好权重分布',
      topWorn: '高频穿着单品 Top 5',
      gapsTitle: '衣橱结构补全建议',
      times: (n) => `${n} 次`,
      cpw: (v) => `单次成本 ${v}`,
    },
    categories: {
      all: '全部单品',
      outerwear: '外套',
      top: '上装',
      bottom: '下装',
      dress: '连衣裙',
      shoes: '鞋履',
      accessory: '配饰',
    },
    seasons: {
      all: '四季皆宜',
      spring: '春季',
      summer: '夏季',
      autumn: '秋季',
      winter: '冬季',
    },
    styles: {
      minimalist: '极简质感',
      business: '知性通勤',
      casual: '松弛休闲',
      street: '都市街头',
      vintage: '复古摩登',
      sporty: '轻运动风',
    },
    occasions: {
      commute: '日常通勤',
      casual: '周末休闲',
      date: '晚餐约会',
      formal: '正式会议',
      travel: '短途旅行',
      sport: '轻盈运动',
    },
  },
  'zh-TW': {
    nav: {
      wardrobe: '智能衣櫥',
      recommend: '穿搭推薦',
      tryon: '虛擬試穿',
      calendar: '穿搭日曆',
      insights: '偏好洞察',
    },
    auth: {
      signIn: 'Google 登入',
      signedInFallback: '已登入',
      signInSave: '登入保存',
      importDemo: '一鍵匯入精選範例',
      demoTitle: '目前為精選範例衣櫥',
      demoDesc: '登入 Google 帳號後即可永久保存你的衣物、穿搭收藏與每日 OOTD 日記。',
      emptyCloudTitle: '你的雲端衣櫥還是空的',
      emptyCloudDesc: '你可以直接上傳衣物照片辨識錄入，或一鍵匯入 12 件極簡基礎款開始體驗。',
    },
    wardrobe: {
      title: '我的智能衣櫥',
      desc: (visible, archived) =>
        `共收錄 ${visible} 件在用單品${archived > 0 ? `（另有 ${archived} 件已封存）` : ''}。點擊任意單品可檢視詳情、編輯屬性或封存收納。`,
      addBtn: 'AI 辨識錄入單品',
      searchPlaceholder: '搜尋名稱、顏色、面料或尺碼...',
      archivedPill: (n) => `已封存 (${n})`,
      archivedBadge: '已封存',
      warmth: (w) => `保暖 ${w}/5`,
      worn: (n) => `已穿 ${n} 次`,
      emptyArchived: '暫無已封存的閒置單品。',
      emptyFiltered: '目前篩選條件下沒有符合的單品。',
    },
    recommend: {
      title: '天氣與偏好穿搭推薦',
      desc: '綜合目前氣溫、色彩和諧度、場合需求以及你的歷史按讚偏好，為你產生高契合度穿搭方案。',
      occasionLabel: '場合：',
      styleLabel: '風格：',
      allStyles: '全部風格',
      matchScore: (s) => `契合 ${s}%`,
      tryOnBtn: '去試穿',
      logTodayBtn: '設為今日穿搭',
      humidity: (h) => `濕度 ${h}%`,
      wind: (w) => `風速 ${w} km/h`,
    },
    tryon: {
      title: 'AI 虛擬試穿工作室',
      desc: '支援自由疊穿不同品類單品，即時查看色彩和諧度與保暖指數，也可上傳人像照片預覽搭配效果。',
    },
    calendar: {
      title: '穿搭日程與每日 OOTD',
      desc: '支援完整月檢視與一週預覽，規劃未來穿搭、編輯或刪除歷史 OOTD 紀錄，自動累計穿著頻次。',
    },
    insights: {
      title: '偏好學習與衣櫥洞察',
      desc: '依據你的按讚回饋、穿搭紀錄與穿著成本分析，持續進化你的專屬 AI 造型模型。',
      totalItems: '衣櫥單品總數',
      totalWears: '累計穿著次數',
      avgCpw: '平均單次成本',
      feedbackCount: '已學習偏好回饋',
      styleDist: '風格偏好權重分佈',
      topWorn: '高頻穿著單品 Top 5',
      gapsTitle: '衣櫥結構補全建議',
      times: (n) => `${n} 次`,
      cpw: (v) => `單次成本 ${v}`,
    },
    categories: {
      all: '全部單品',
      outerwear: '外套',
      top: '上裝',
      bottom: '下裝',
      dress: '連身裙',
      shoes: '鞋履',
      accessory: '配件',
    },
    seasons: {
      all: '四季皆宜',
      spring: '春季',
      summer: '夏季',
      autumn: '秋季',
      winter: '冬季',
    },
    styles: {
      minimalist: '極簡質感',
      business: '知性通勤',
      casual: '鬆弛休閒',
      street: '都市街頭',
      vintage: '復古摩登',
      sporty: '輕運動風',
    },
    occasions: {
      commute: '日常通勤',
      casual: '週末休閒',
      date: '晚餐約會',
      formal: '正式會議',
      travel: '短途旅行',
      sport: '輕盈運動',
    },
  },
  en: {
    nav: {
      wardrobe: 'Wardrobe',
      recommend: 'Styling',
      tryon: 'Try-On',
      calendar: 'Calendar',
      insights: 'Insights',
    },
    auth: {
      signIn: 'Sign in',
      signedInFallback: 'Account',
      signInSave: 'Sign in to Save',
      importDemo: 'Import Demo Items',
      demoTitle: 'Previewing Demo Wardrobe',
      demoDesc: 'Sign in with Google to permanently save your garments, outfits, and daily OOTD logs.',
      emptyCloudTitle: 'Your cloud wardrobe is empty',
      emptyCloudDesc: 'Upload garment photos to catalog them, or import 12 curated essentials to start.',
    },
    wardrobe: {
      title: 'My Smart Wardrobe',
      desc: (visible, archived) =>
        `${visible} active items${archived > 0 ? ` (${archived} archived)` : ''}. Click any piece to view details, edit attributes, or archive it.`,
      addBtn: 'AI Add Garment',
      searchPlaceholder: 'Search name, color, fabric, or size...',
      archivedPill: (n) => `Archived (${n})`,
      archivedBadge: 'Archived',
      warmth: (w) => `Warmth ${w}/5`,
      worn: (n) => `Worn ${n}x`,
      emptyArchived: 'No archived items yet.',
      emptyFiltered: 'No garments match the current filter.',
    },
    recommend: {
      title: 'Weather & Style Recommendations',
      desc: 'Scored by live temperature, color harmony, occasion, body profile, and your learned style preferences.',
      occasionLabel: 'Occasion: ',
      styleLabel: 'Style: ',
      allStyles: 'All Styles',
      matchScore: (s) => `${s}% match`,
      tryOnBtn: 'Try On',
      logTodayBtn: 'Log Today',
      humidity: (h) => `Humidity ${h}%`,
      wind: (w) => `Wind ${w} km/h`,
    },
    tryon: {
      title: 'AI Virtual Try-On Studio',
      desc: 'Layer garments freely across categories, inspect warmth and color harmony, or upload your own portrait.',
    },
    calendar: {
      title: 'Outfit Planner & Daily OOTD',
      desc: 'Switch between full month view and weekly preview, edit or delete past logs, and track wear counts.',
    },
    insights: {
      title: 'Preference Learning & Insights',
      desc: 'Continuously adapts recommendations based on your likes, wear history, and cost-per-wear metrics.',
      totalItems: 'Total Items',
      totalWears: 'Total Wears',
      avgCpw: 'Avg. Cost/Wear',
      feedbackCount: 'Learned Signals',
      styleDist: 'Style Preference Weights',
      topWorn: 'Most Worn Top 5',
      gapsTitle: 'Wardrobe Suggestions',
      times: (n) => `${n}x`,
      cpw: (v) => `CPW ${v}`,
    },
    categories: {
      all: 'All Items',
      outerwear: 'Outerwear',
      top: 'Tops',
      bottom: 'Bottoms',
      dress: 'Dresses',
      shoes: 'Shoes',
      accessory: 'Accessories',
    },
    seasons: {
      all: 'All Seasons',
      spring: 'Spring',
      summer: 'Summer',
      autumn: 'Autumn',
      winter: 'Winter',
    },
    styles: {
      minimalist: 'Minimalist',
      business: 'Business',
      casual: 'Casual',
      street: 'Streetwear',
      vintage: 'Vintage',
      sporty: 'Sporty',
    },
    occasions: {
      commute: 'Commute',
      casual: 'Weekend',
      date: 'Date Night',
      formal: 'Formal',
      travel: 'Travel',
      sport: 'Active',
    },
  },
};
