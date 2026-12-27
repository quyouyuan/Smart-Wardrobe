const CATEGORY_LABELS = {
  all: '全部',
  outerwear: '外套',
  top: '上装',
  bottom: '下装',
  dress: '连衣裙',
  shoes: '鞋履',
  accessory: '配饰',
};

const CATEGORY_GLYPH = {
  outerwear: 'COAT',
  top: 'TOP',
  bottom: 'PANT',
  dress: 'DRESS',
  shoes: 'SHOE',
  accessory: 'BAG',
};

const SEASON_LABELS = {
  all: '四季',
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
};

const STYLE_LABELS = {
  minimalist: '极简质感',
  business: '知性通勤',
  casual: '松弛休闲',
  street: '都市街头',
  vintage: '复古摩登',
  sporty: '轻运动风',
};

const OCCASION_LABELS = {
  commute: '日常通勤',
  casual: '周末休闲',
  date: '晚餐约会',
  formal: '正式会议',
  travel: '短途旅行',
  sport: '轻盈运动',
};

const CITIES = [
  { key: 'taipei', label: '台北' },
  { key: 'shanghai', label: '上海' },
  { key: 'beijing', label: '北京' },
  { key: 'tokyo', label: '东京' },
  { key: 'london', label: '伦敦' },
  { key: 'paris', label: '巴黎' },
  { key: 'newyork', label: '纽约' },
];

const COLOR_PALETTE = [
  { name: '暖驼色', hex: '#B89572' },
  { name: '象牙白', hex: '#F0ECE4' },
  { name: '炭灰色', hex: '#434345' },
  { name: '深海军蓝', hex: '#283548' },
  { name: '曜石黑', hex: '#232221' },
  { name: '鼠尾草绿', hex: '#7A8C7E' },
  { name: '燕麦米', hex: '#D8CFC2' },
  { name: '酒红色', hex: '#6E3238' },
  { name: '丹宁蓝', hex: '#546D8A' },
  { name: '雾霾粉', hex: '#C8A5A0' },
];

function getOffsetDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEMO_WARDROBE = [
  { id: 'demo-trench', name: '经典羊毛双排扣风衣', category: 'outerwear', colorName: '暖驼色', colorHex: '#B89572', season: 'autumn', styleTag: 'minimalist', fabric: '精纺羊毛', warmth: 4, wearCount: 18, price: 2680, imageUrl: '' },
  { id: 'demo-blazer', name: '微廓形单排扣西装', category: 'outerwear', colorName: '深海军蓝', colorHex: '#283548', season: 'all', styleTag: 'business', fabric: '高支精纺', warmth: 3, wearCount: 24, price: 1890, imageUrl: '' },
  { id: 'demo-cashmere', name: '圆领罗纹羊绒衫', category: 'top', colorName: '象牙白', colorHex: '#F0ECE4', season: 'autumn', styleTag: 'minimalist', fabric: '100%山羊绒', warmth: 3, wearCount: 31, price: 1280, imageUrl: '' },
  { id: 'demo-shirt', name: '垂感真丝府绸衬衫', category: 'top', colorName: '浅灰蓝', colorHex: '#A9B6C4', season: 'spring', styleTag: 'business', fabric: '桑蚕丝棉', warmth: 2, wearCount: 22, price: 690, imageUrl: '' },
  { id: 'demo-tee', name: '重磅有机棉短袖', category: 'top', colorName: '燕麦米', colorHex: '#D8CFC2', season: 'summer', styleTag: 'casual', fabric: '长绒棉', warmth: 1, wearCount: 40, price: 260, imageUrl: '' },
  { id: 'demo-trousers', name: '高腰双褶阔腿西裤', category: 'bottom', colorName: '炭灰色', colorHex: '#434345', season: 'all', styleTag: 'business', fabric: '抗皱羊毛', warmth: 3, wearCount: 29, price: 890, imageUrl: '' },
  { id: 'demo-jeans', name: '直筒原色丹宁裤', category: 'bottom', colorName: '丹宁蓝', colorHex: '#546D8A', season: 'all', styleTag: 'casual', fabric: '赤耳丹宁', warmth: 2, wearCount: 35, price: 780, imageUrl: '' },
  { id: 'demo-skirt', name: '醋酸缎面半身裙', category: 'bottom', colorName: '鼠尾草绿', colorHex: '#7A8C7E', season: 'spring', styleTag: 'vintage', fabric: '三醋酸缎', warmth: 1, wearCount: 11, price: 920, imageUrl: '' },
  { id: 'demo-dress', name: '法式收腰针织裙', category: 'dress', colorName: '酒红色', colorHex: '#6E3238', season: 'autumn', styleTag: 'vintage', fabric: '美丽诺羊毛', warmth: 3, wearCount: 9, price: 1480, imageUrl: '' },
  { id: 'demo-loafers', name: '方头牛皮乐福鞋', category: 'shoes', colorName: '曜石黑', colorHex: '#232221', season: 'all', styleTag: 'minimalist', fabric: '头层牛皮', warmth: 2, wearCount: 38, price: 1350, imageUrl: '' },
  { id: 'demo-sneakers', name: '复古德训拼色鞋', category: 'shoes', colorName: '燕麦米', colorHex: '#D8CFC2', season: 'all', styleTag: 'sporty', fabric: '翻毛皮', warmth: 2, wearCount: 27, price: 890, imageUrl: '' },
  { id: 'demo-tote', name: '建筑感柔软托特包', category: 'accessory', colorName: '琥珀棕', colorHex: '#7E5438', season: 'all', styleTag: 'minimalist', fabric: '全粒面革', warmth: 1, wearCount: 33, price: 2100, imageUrl: '' },
];

const DEMO_LOGS = [
  { id: 'demo-log-1', date: getOffsetDate(-2), outfitTitle: '暖驼静奢通勤', itemIds: ['demo-trench', 'demo-cashmere', 'demo-trousers', 'demo-loafers'], weatherLabel: '多云 · 18°C', tempC: 18, occasion: 'commute', mood: '从容自信', notes: '羊绒内搭与驼色风衣色阶非常和谐。' },
  { id: 'demo-log-2', date: getOffsetDate(-1), outfitTitle: '海军蓝精裁组合', itemIds: ['demo-blazer', 'demo-shirt', 'demo-jeans', 'demo-loafers'], weatherLabel: '晴朗 · 21°C', tempC: 21, occasion: 'casual', mood: '清爽利落', notes: '用牛仔裤中和西装正式感。' },
  { id: 'demo-log-3', date: getOffsetDate(0), outfitTitle: '鼠尾草绿轻约会', itemIds: ['demo-cashmere', 'demo-skirt', 'demo-loafers'], weatherLabel: '微风 · 22°C', tempC: 22, occasion: 'date', mood: '温柔优雅', notes: '材质光泽对比高级。' },
];

function isNeutralHex(hex) {
  const clean = (hex || '#888888').replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return Math.max(r, g, b) - Math.min(r, g, b) < 34;
}

function generateRecommendations(items, opts) {
  const tempC = Number(opts.tempC ?? 20);
  const occasion = opts.occasion || 'commute';
  const styleFilter = opts.styleFilter || 'all';
  const styleScores = opts.styleScores || {};

  const outerwear = items.filter((i) => i.category === 'outerwear');
  const tops = items.filter((i) => i.category === 'top');
  const bottoms = items.filter((i) => i.category === 'bottom');
  const shoes = items.filter((i) => i.category === 'shoes');

  const targetWarmth = tempC <= 8 ? 10 : tempC <= 15 ? 8 : tempC <= 21 ? 6 : 4;
  const needsCoat = tempC <= 22;

  const combos = [];
  tops.slice(0, 5).forEach((t) => {
    bottoms.slice(0, 5).forEach((b) => {
      if (needsCoat && outerwear.length) {
        outerwear.slice(0, 3).forEach((c) => combos.push([c, t, b]));
      } else {
        combos.push([t, b]);
      }
    });
  });

  const seen = new Set();
  return combos
    .map((arr, idx) => {
      const picked = shoes.length ? [...arr, shoes[idx % shoes.length]] : arr.slice();
      const totalWarmth = picked.reduce((s, i) => s + Number(i.warmth || 2), 0);
      const warmthScore = Math.max(60, 100 - Math.abs(totalWarmth - targetWarmth) * 8);
      const neutralCount = picked.filter((i) => isNeutralHex(i.colorHex)).length;
      const harmonyScore = Math.min(99, 76 + neutralCount * 5);

      const counts = {};
      picked.forEach((i) => { counts[i.styleTag] = (counts[i.styleTag] || 0) + 1; });
      const dominantStyle = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || 'minimalist';
      const learned = Number(styleScores[dominantStyle] || 0) * 3;
      const filterAdj = styleFilter === 'all' || dominantStyle === styleFilter ? 6 : -10;
      const score = Math.max(65, Math.min(99, Math.round(warmthScore * 0.45 + harmonyScore * 0.42 + filterAdj + learned + (occasion === 'commute' && dominantStyle === 'business' ? 6 : 2))));

      return {
        key: picked.map((i) => i.id).join('_'),
        title: `${picked[0].colorName}${STYLE_LABELS[dominantStyle] || '日常'}组合`,
        styleTag: dominantStyle,
        styleLabel: STYLE_LABELS[dominantStyle] || '极简质感',
        occasion,
        occasionLabel: OCCASION_LABELS[occasion] || '日常通勤',
        items: picked,
        itemIds: picked.map((i) => i.id),
        score,
        reason: `${tempC}°C 保暖匹配 ${Math.round(warmthScore)}%，${neutralCount} 件中性色构建和谐色阶。`,
      };
    })
    .sort((a, b) => b.score - a.score)
    .filter((o) => {
      if (seen.has(o.key)) return false;
      seen.add(o.key);
      return true;
    })
    .slice(0, 5);
}

module.exports = {
  CATEGORY_LABELS,
  CATEGORY_GLYPH,
  SEASON_LABELS,
  STYLE_LABELS,
  OCCASION_LABELS,
  CITIES,
  COLOR_PALETTE,
  DEMO_WARDROBE,
  DEMO_LOGS,
  getOffsetDate,
  isNeutralHex,
  generateRecommendations,
};
