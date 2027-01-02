export const CATEGORY_LABELS = {
  all: '全部单品',
  outerwear: '外套',
  top: '上装',
  bottom: '下装',
  dress: '连衣裙',
  shoes: '鞋履',
  accessory: '配饰',
};

export const SEASON_LABELS = {
  all: '四季皆宜',
  spring: '春季',
  summer: '夏季',
  autumn: '秋季',
  winter: '冬季',
};

export const STYLE_LABELS = {
  minimalist: '极简质感',
  business: '知性通勤',
  casual: '松弛休闲',
  street: '都市街头',
  vintage: '复古摩登',
  sporty: '轻运动风',
};

export const OCCASION_LABELS = {
  commute: '日常通勤',
  casual: '周末休闲',
  date: '晚餐约会',
  formal: '正式会议',
  travel: '短途旅行',
  sport: '轻盈运动',
};

export const CITIES = [
  { key: 'taipei', label: '台北' },
  { key: 'shanghai', label: '上海' },
  { key: 'beijing', label: '北京' },
  { key: 'tokyo', label: '东京' },
  { key: 'london', label: '伦敦' },
  { key: 'paris', label: '巴黎' },
  { key: 'newyork', label: '纽约' },
];

export const COLOR_PALETTE = [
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
  { name: '琥珀棕', hex: '#7E5438' },
  { name: '浅灰蓝', hex: '#A9B6C4' },
];

export const DEMO_WARDROBE = [
  {
    id: 'demo-trench',
    name: '经典羊毛双排扣风衣',
    category: 'outerwear',
    subCategory: '风衣 / 大衣',
    colorName: '暖驼色',
    colorHex: '#B89572',
    season: 'autumn',
    styleTag: 'minimalist',
    fabric: '精纺羊毛混纺',
    warmth: 4,
    wearCount: 18,
    price: 2680,
    silhouette: 'trench',
    aiConfidence: 0.98,
    isDemo: true,
  },
  {
    id: 'demo-blazer',
    name: '微廓形单排扣西装外套',
    category: 'outerwear',
    subCategory: '西装外套',
    colorName: '深海军蓝',
    colorHex: '#283548',
    season: 'all',
    styleTag: 'business',
    fabric: '高支精纺羊毛',
    warmth: 3,
    wearCount: 24,
    price: 1890,
    silhouette: 'blazer',
    aiConfidence: 0.97,
    isDemo: true,
  },
  {
    id: 'demo-cashmere',
    name: '圆领罗纹山羊绒针织衫',
    category: 'top',
    subCategory: '针织衫',
    colorName: '象牙白',
    colorHex: '#F0ECE4',
    season: 'autumn',
    styleTag: 'minimalist',
    fabric: '100% 山羊绒',
    warmth: 3,
    wearCount: 31,
    price: 1280,
    silhouette: 'sweater',
    aiConfidence: 0.96,
    isDemo: true,
  },
  {
    id: 'demo-shirt',
    name: '垂感真丝府绸衬衫',
    category: 'top',
    subCategory: '衬衫',
    colorName: '浅灰蓝',
    colorHex: '#A9B6C4',
    season: 'spring',
    styleTag: 'business',
    fabric: '重磅桑蚕丝棉',
    warmth: 2,
    wearCount: 22,
    price: 690,
    silhouette: 'shirt',
    aiConfidence: 0.95,
    isDemo: true,
  },
  {
    id: 'demo-tee',
    name: '重磅有机棉基础短袖',
    category: 'top',
    subCategory: 'T恤',
    colorName: '燕麦米',
    colorHex: '#D8CFC2',
    season: 'summer',
    styleTag: 'casual',
    fabric: '260g 长绒棉',
    warmth: 1,
    wearCount: 40,
    price: 260,
    silhouette: 'tee',
    aiConfidence: 0.99,
    isDemo: true,
  },
  {
    id: 'demo-trousers',
    name: '高腰双褶阔腿西裤',
    category: 'bottom',
    subCategory: '西裤',
    colorName: '炭灰色',
    colorHex: '#434345',
    season: 'all',
    styleTag: 'business',
    fabric: '抗皱羊毛混纺',
    warmth: 3,
    wearCount: 29,
    price: 890,
    silhouette: 'trousers',
    aiConfidence: 0.97,
    isDemo: true,
  },
  {
    id: 'demo-jeans',
    name: '直筒原色丹宁牛仔裤',
    category: 'bottom',
    subCategory: '牛仔裤',
    colorName: '丹宁蓝',
    colorHex: '#546D8A',
    season: 'all',
    styleTag: 'casual',
    fabric: '赤耳全棉丹宁',
    warmth: 2,
    wearCount: 35,
    price: 780,
    silhouette: 'jeans',
    aiConfidence: 0.96,
    isDemo: true,
  },
  {
    id: 'demo-skirt',
    name: '醋酸缎面斜裁半身裙',
    category: 'bottom',
    subCategory: '半身裙',
    colorName: '鼠尾草绿',
    colorHex: '#7A8C7E',
    season: 'spring',
    styleTag: 'vintage',
    fabric: '进口三醋酸缎',
    warmth: 1,
    wearCount: 11,
    price: 920,
    silhouette: 'skirt',
    aiConfidence: 0.94,
    isDemo: true,
  },
  {
    id: 'demo-dress',
    name: '法式收腰针织连衣裙',
    category: 'dress',
    subCategory: '连衣裙',
    colorName: '酒红色',
    colorHex: '#6E3238',
    season: 'autumn',
    styleTag: 'vintage',
    fabric: '美丽诺羊毛',
    warmth: 3,
    wearCount: 9,
    price: 1480,
    silhouette: 'dress',
    aiConfidence: 0.95,
    isDemo: true,
  },
  {
    id: 'demo-loafers',
    name: '方头小牛皮乐福鞋',
    category: 'shoes',
    subCategory: '乐福鞋',
    colorName: '曜石黑',
    colorHex: '#232221',
    season: 'all',
    styleTag: 'minimalist',
    fabric: '植鞣头层牛皮',
    warmth: 2,
    wearCount: 38,
    price: 1350,
    silhouette: 'loafers',
    aiConfidence: 0.98,
    isDemo: true,
  },
  {
    id: 'demo-sneakers',
    name: '复古德训拼色板鞋',
    category: 'shoes',
    subCategory: '运动鞋',
    colorName: '燕麦米',
    colorHex: '#D8CFC2',
    season: 'all',
    styleTag: 'sporty',
    fabric: '翻毛皮与牛皮',
    warmth: 2,
    wearCount: 27,
    price: 890,
    silhouette: 'sneakers',
    aiConfidence: 0.97,
    isDemo: true,
  },
  {
    id: 'demo-tote',
    name: '建筑感柔软托特包',
    category: 'accessory',
    subCategory: '手袋',
    colorName: '琥珀棕',
    colorHex: '#7E5438',
    season: 'all',
    styleTag: 'minimalist',
    fabric: '粒面全粒面革',
    warmth: 1,
    wearCount: 33,
    price: 2100,
    silhouette: 'tote',
    aiConfidence: 0.96,
    isDemo: true,
  },
];

export const DEMO_LOGS = [
  {
    id: 'demo-log-1',
    date: getOffsetDate(-2),
    outfitTitle: '暖驼静奢通勤Look',
    itemIds: ['demo-trench', 'demo-cashmere', 'demo-trousers', 'demo-loafers', 'demo-tote'],
    weatherLabel: '多云 · 18°C',
    tempC: 18,
    occasion: 'commute',
    mood: '从容自信',
    notes: '羊绒内搭与驼色风衣色阶非常和谐，会议与咖啡间切换自然。',
    isDemo: true,
  },
  {
    id: 'demo-log-2',
    date: getOffsetDate(-1),
    outfitTitle: '都市海军蓝精裁组合',
    itemIds: ['demo-blazer', 'demo-shirt', 'demo-jeans', 'demo-loafers'],
    weatherLabel: '晴朗 · 21°C',
    tempC: 21,
    occasion: 'casual',
    mood: '清爽利落',
    notes: '用牛仔裤中和了西装的正式感，周末展览也很出片。',
    isDemo: true,
  },
  {
    id: 'demo-log-3',
    date: getOffsetDate(0),
    outfitTitle: '醋酸鼠尾草绿轻约会',
    itemIds: ['demo-cashmere', 'demo-skirt', 'demo-loafers', 'demo-tote'],
    weatherLabel: '微风 · 22°C',
    tempC: 22,
    occasion: 'date',
    mood: '温柔优雅',
    notes: '材质光泽对比很高级，室内外温差刚刚好。',
    isDemo: true,
  },
];

export function getOffsetDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function hexToRgb(hex) {
  const h = (hex || '#888888').replace('#', '');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function colorDistance(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

export function isNeutralHex(hex) {
  const { r, g, b } = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min < 34;
}

export function closestPaletteColor(r, g, b) {
  let best = COLOR_PALETTE[0];
  let minD = Infinity;
  for (const c of COLOR_PALETTE) {
    const rgb = hexToRgb(c.hex);
    const d = Math.sqrt((rgb.r - r) ** 2 + (rgb.g - g) ** 2 + (rgb.b - b) ** 2);
    if (d < minD) {
      minD = d;
      best = c;
    }
  }
  return best;
}

/**
 * Analyze an uploaded garment image on a client canvas to extract dominant color
 * and infer garment metadata for rapid AI wardrobe cataloging.
 */
export async function analyzeGarmentImage(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // Resize/compress to fit neatly inside Firestore document limits
  const result = await new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 420;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Sample center region to avoid white/off-white photo background
      const sx = Math.floor(canvas.width * 0.25);
      const sy = Math.floor(canvas.height * 0.25);
      const sw = Math.max(1, Math.floor(canvas.width * 0.5));
      const sh = Math.max(1, Math.floor(canvas.height * 0.5));
      const pixels = ctx.getImageData(sx, sy, sw, sh).data;
      let rSum = 0, gSum = 0, bSum = 0, count = 0;
      for (let i = 0; i < pixels.length; i += 16) {
        const pr = pixels[i], pg = pixels[i + 1], pb = pixels[i + 2];
        const lum = 0.299 * pr + 0.587 * pg + 0.114 * pb;
        if (lum < 245) {
          rSum += pr; gSum += pg; bSum += pb; count++;
        }
      }
      const avgR = count ? Math.round(rSum / count) : 180;
      const avgG = count ? Math.round(gSum / count) : 150;
      const avgB = count ? Math.round(bSum / count) : 120;
      const color = closestPaletteColor(avgR, avgG, avgB);
      const compressed = canvas.toDataURL('image/jpeg', 0.72);
      resolve({ compressed, color, aspect: img.height / Math.max(1, img.width) });
    };
    img.src = dataUrl;
  });

  // Infer category/silhouette from filename keywords + aspect ratio
  const fname = (file.name || '').toLowerCase();
  let category = 'top';
  let subCategory = '上装单品';
  let silhouette = 'sweater';
  let warmth = 3;
  let season = 'autumn';
  let name = `${result.color.name}质感针织上衣`;

  if (/coat|trench|jacket|blazer|风衣|大衣|外套|西装/.test(fname)) {
    category = 'outerwear'; subCategory = '外套 / 大衣'; silhouette = /blazer|西装/.test(fname) ? 'blazer' : 'trench'; warmth = 4; season = 'autumn';
    name = `${result.color.name}${silhouette === 'blazer' ? '剪裁西装外套' : '廓形羊毛风衣'}`;
  } else if (/pant|trouser|jean|skirt|裤|裙/.test(fname)) {
    category = 'bottom'; subCategory = /skirt|裙/.test(fname) ? '半身裙' : '长裤'; silhouette = /skirt|裙/.test(fname) ? 'skirt' : /jean|牛仔/.test(fname) ? 'jeans' : 'trousers'; warmth = 2; season = 'all';
    name = `${result.color.name}${subCategory}`;
  } else if (/dress|连衣裙|长裙/.test(fname)) {
    category = 'dress'; subCategory = '连衣裙'; silhouette = 'dress'; warmth = 2; season = 'spring';
    name = `${result.color.name}剪裁连衣裙`;
  } else if (/shoe|boot|sneaker|loafer|鞋/.test(fname)) {
    category = 'shoes'; subCategory = '鞋履'; silhouette = /sneaker|运动/.test(fname) ? 'sneakers' : 'loafers'; warmth = 2; season = 'all';
    name = `${result.color.name}${silhouette === 'sneakers' ? '复古运动鞋' : '简约乐福鞋'}`;
  } else if (/bag|tote|scarf|包|围巾/.test(fname)) {
    category = 'accessory'; subCategory = '配饰 / 手袋'; silhouette = 'tote'; warmth = 1; season = 'all';
    name = `${result.color.name}皮革托特包`;
  } else if (/shirt|tee|衬衫|t恤/.test(fname)) {
    category = 'top'; subCategory = /shirt|衬衫/.test(fname) ? '衬衫' : 'T恤'; silhouette = /shirt|衬衫/.test(fname) ? 'shirt' : 'tee'; warmth = 1; season = 'spring';
    name = `${result.color.name}${subCategory}`;
  } else if (result.aspect > 1.38) {
    category = 'bottom'; subCategory = '直筒长裤'; silhouette = 'trousers'; warmth = 2; season = 'all';
    name = `${result.color.name}高腰直筒裤`;
  }

  return {
    name,
    category,
    subCategory,
    colorName: result.color.name,
    colorHex: result.color.hex,
    season,
    styleTag: isNeutralHex(result.color.hex) ? 'minimalist' : 'casual',
    fabric: category === 'shoes' || category === 'accessory' ? '头层牛皮' : category === 'outerwear' ? '羊毛混纺' : '天然混纺面料',
    warmth,
    wearCount: 0,
    price: category === 'outerwear' ? 1680 : 680,
    silhouette,
    imageUrl: result.compressed.length < 240000 ? result.compressed : '',
    aiConfidence: Number((0.91 + Math.random() * 0.08).toFixed(2)),
  };
}

export const SKIN_TONE_LABELS = {
  warm: '暖调肤色',
  cool: '冷调肤色',
  neutral: '中性肤色',
};

export const FIT_LABELS = {
  slim: '修身利落',
  regular: '合身标准',
  relaxed: '宽松松弛',
  oversized: '廓形潮流',
};

const SKIN_TONE_COLOR_AFFINITY = {
  warm: ['暖驼色', '燕麦米', '象牙白', '琥珀棕', '酒红色'],
  cool: ['浅灰蓝', '深海军蓝', '炭灰色', '鼠尾草绿', '雾霾粉', '曜石黑'],
  neutral: ['象牙白', '燕麦米', '炭灰色', '暖驼色', '深海军蓝'],
};

/**
 * Generates personalized outfit recommendations scored by weather warmth,
 * color harmony, occasion match, learned user style weights, and body/style profile.
 */
export function generateRecommendations(
  items,
  {
    tempC = 19,
    weatherTag = 'cloudy',
    occasion = 'commute',
    styleFilter = 'all',
    styleScores = {},
    warmthBias = 0,
    skinTone = 'neutral',
    fitPreference = 'regular',
    avoidColors = [],
    avoidElements = '',
    locale = 'zh-CN',
    tempUnit = 'C',
  }
) {
  const outerwear = items.filter((i) => i.category === 'outerwear');
  const tops = items.filter((i) => i.category === 'top');
  const bottoms = items.filter((i) => i.category === 'bottom');
  const dresses = items.filter((i) => i.category === 'dress');
  const shoes = items.filter((i) => i.category === 'shoes');
  const accessories = items.filter((i) => i.category === 'accessory');

  const baseTargetWarmth = tempC <= 8 ? 10 : tempC <= 15 ? 8 : tempC <= 21 ? 6 : tempC <= 26 ? 4 : 3;
  const targetWarmth = Math.max(2, Math.min(14, baseTargetWarmth + Number(warmthBias || 0)));
  const needsOuterwear = tempC <= 22 || weatherTag === 'rain' || Number(warmthBias || 0) >= 2;

  const avoidColorSet = new Set(Array.isArray(avoidColors) ? avoidColors : []);
  const avoidKeywords = String(avoidElements || '')
    .split(/[,，、\s]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const affinityColors = SKIN_TONE_COLOR_AFFINITY[skinTone] || SKIN_TONE_COLOR_AFFINITY.neutral;

  const candidates = [];

  for (const top of tops.slice(0, 6)) {
    for (const bottom of bottoms.slice(0, 6)) {
      const base = [top, bottom];
      if (needsOuterwear && outerwear.length > 0) {
        for (const coat of outerwear.slice(0, 4)) {
          candidates.push([coat, ...base]);
        }
      } else {
        candidates.push(base);
      }
    }
  }
  for (const dress of dresses.slice(0, 3)) {
    candidates.push(needsOuterwear && outerwear[0] ? [outerwear[0], dress] : [dress]);
  }

  const tempLabel = tempUnit === 'F' ? `${Math.round((tempC * 9) / 5 + 32)}°F` : `${Math.round(tempC)}°C`;
  const EN_STYLE = {
    minimalist: 'Minimalist',
    business: 'Smart Business',
    casual: 'Relaxed Casual',
    street: 'Urban Street',
    vintage: 'Modern Vintage',
    sporty: 'Athleisure',
  };
  const TW_STYLE = {
    minimalist: '極簡質感',
    business: '知性通勤',
    casual: '鬆弛休閒',
    street: '都市街頭',
    vintage: '復古摩登',
    sporty: '輕運動風',
  };
  const EN_COLOR = {
    暖驼色: 'Warm Camel',
    象牙白: 'Ivory',
    炭灰色: 'Charcoal',
    深海军蓝: 'Deep Navy',
    曜石黑: 'Obsidian',
    鼠尾草绿: 'Sage Green',
    燕麦米: 'Oatmeal',
    酒红色: 'Burgundy',
    丹宁蓝: 'Denim Blue',
    雾霾粉: 'Dusty Rose',
    琥珀棕: 'Amber Brown',
    浅灰蓝: 'Slate Blue',
  };
  const EN_SKIN = {
    warm: 'warm undertone',
    cool: 'cool undertone',
    neutral: 'neutral undertone',
    olive: 'olive undertone',
  };
  const TW_SKIN = {
    warm: '暖調膚色',
    cool: '冷調膚色',
    neutral: '中性膚色',
    olive: '自然橄欖肌',
  };

  const scored = candidates.map((combo, idx) => {
    const picked = [...combo];
    if (shoes.length > 0) {
      const shoe = shoes[idx % shoes.length];
      picked.push(shoe);
    }
    if (accessories.length > 0 && (occasion === 'commute' || occasion === 'date' || occasion === 'formal')) {
      picked.push(accessories[0]);
    }

    const totalWarmth = picked.reduce((s, i) => s + Number(i.warmth || 2), 0);
    const warmthDelta = Math.abs(totalWarmth - targetWarmth);
    const warmthScore = Math.max(58, 100 - warmthDelta * 8);

    const neutralCount = picked.filter((i) => isNeutralHex(i.colorHex)).length;
    const harmonyScore = Math.min(99, 76 + neutralCount * 5 + (picked.length <= 5 ? 6 : 0));

    const styleCounts = {};
    picked.forEach((i) => {
      styleCounts[i.styleTag] = (styleCounts[i.styleTag] || 0) + 1;
    });
    const dominantStyle = Object.entries(styleCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'minimalist';
    const learnedBonus = Number(styleScores[dominantStyle] || 0) * 3;
    const filterBonus = styleFilter === 'all' || dominantStyle === styleFilter ? 6 : -10;
    const occasionBonus =
      (occasion === 'commute' || occasion === 'formal') && (dominantStyle === 'business' || dominantStyle === 'minimalist')
        ? 8
        : occasion === 'casual' && (dominantStyle === 'casual' || dominantStyle === 'sporty')
          ? 8
          : occasion === 'date' && (dominantStyle === 'vintage' || dominantStyle === 'minimalist')
            ? 8
            : 2;

    const skinMatches = picked.filter((i) => affinityColors.includes(i.colorName)).length;
    const skinBonus = Math.min(8, skinMatches * 2);

    const fitBonus =
      (fitPreference === 'relaxed' || fitPreference === 'oversized') &&
      picked.some((i) => /廓形|阔腿|宽松|直筒/.test(i.name || ''))
        ? 4
        : fitPreference === 'slim' && picked.some((i) => /修身|收腰|西裤|西装/.test(i.name || ''))
          ? 4
          : 0;

    const avoidColorHits = picked.filter((i) => avoidColorSet.has(i.colorName)).length;
    const avoidKeywordHits = avoidKeywords.length
      ? picked.filter((i) => {
          const hay = `${i.name || ''} ${i.fabric || ''} ${i.notes || ''}`.toLowerCase();
          return avoidKeywords.some((kw) => hay.includes(kw));
        }).length
      : 0;

    const penalty = avoidColorHits * 18 + avoidKeywordHits * 14;

    const score = Math.max(
      45,
      Math.min(
        99,
        Math.round(warmthScore * 0.4 + harmonyScore * 0.36 + occasionBonus + filterBonus + learnedBonus + skinBonus + fitBonus - penalty)
      )
    );
    const primary = picked[0];

    let title;
    let reason;
    if (locale === 'en') {
      const colorEn = EN_COLOR[primary.colorName] || primary.colorName;
      title = `${colorEn} ${EN_STYLE[dominantStyle] || 'Daily'} Look`;
      const parts = [
        `${Math.round(warmthScore)}% warmth fit for ${tempLabel}${weatherTag === 'rain' ? ' rain' : ''}`,
        `${neutralCount} neutral anchor piece${neutralCount === 1 ? '' : 's'}`,
      ];
      if (skinMatches > 0) parts.push(`flatters ${EN_SKIN[skinTone] || 'neutral undertone'}`);
      if (avoidColorHits > 0) parts.push(`${avoidColorHits} avoided color${avoidColorHits === 1 ? '' : 's'}`);
      reason = `${parts.join(', ')}.`;
    } else if (locale === 'zh-TW') {
      title = `${primary.colorName}${TW_STYLE[dominantStyle] || '日常'}組合`;
      const parts = [
        `${tempLabel} ${weatherTag === 'rain' ? '雨天' : '適宜溫度'}下保暖度契合 ${Math.round(warmthScore)}%`,
        `${neutralCount} 件中性色建構色階`,
      ];
      if (skinMatches > 0) parts.push(`契合${TW_SKIN[skinTone] || '中性膚色'}`);
      if (avoidColorHits > 0) parts.push(`含 ${avoidColorHits} 件避雷色`);
      reason = `${parts.join('，')}。`;
    } else {
      title = `${primary.colorName}${STYLE_LABELS[dominantStyle] || '日常'}组合`;
      const parts = [
        `${tempLabel} ${weatherTag === 'rain' ? '雨天' : '适宜温度'}下保暖度匹配 ${Math.round(warmthScore)}%`,
        `${neutralCount} 件中性色构建色阶`,
      ];
      if (skinMatches > 0) parts.push(`契合${SKIN_TONE_LABELS[skinTone] || '中性肤色'}`);
      if (avoidColorHits > 0) parts.push(`含 ${avoidColorHits} 件避雷色`);
      reason = `${parts.join('，')}。`;
    }

    return {
      key: picked.map((i) => i.id).join('__'),
      title,
      occasion,
      styleTag: dominantStyle,
      tempC,
      weatherTag,
      items: picked,
      itemIds: picked.map((i) => i.id),
      score,
      warmthScore: Math.round(warmthScore),
      harmonyScore: Math.round(harmonyScore),
      reason,
    };
  });

  // Deduplicate and return top 6 distinct looks
  const seen = new Set();
  return scored
    .sort((a, b) => b.score - a.score)
    .filter((o) => {
      if (seen.has(o.key)) return false;
      seen.add(o.key);
      return true;
    })
    .slice(0, 6);
}
