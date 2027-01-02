const app = getApp();
const { CATEGORY_GLYPH, isNeutralHex } = require('../../utils/wardrobe.js');

const PICKER_SLOTS = [
  { key: 'outerwear', label: '外套' },
  { key: 'top', label: '上装' },
  { key: 'bottom', label: '下装' },
  { key: 'dress', label: '连衣裙' },
  { key: 'shoes', label: '鞋履' },
  { key: 'accessory', label: '配饰' },
];

const AVATAR_PRESETS = [
  {
    id: 'female-long',
    label: '虚拟模特 · 长发',
    gender: 'female',
    hairStyle: 'long',
    skin: '#F3D2BD',
    skinShadow: '#DFB49A',
    hair: '#242021',
    lip: '#D48A84',
  },
  {
    id: 'female-bob',
    label: '虚拟模特 · 短发',
    gender: 'female',
    hairStyle: 'bob',
    skin: '#F5D8C5',
    skinShadow: '#E1B99E',
    hair: '#3A2B24',
    lip: '#D68981',
  },
  {
    id: 'male-short',
    label: '虚拟模特 · 男生',
    gender: 'male',
    hairStyle: 'short',
    skin: '#ECC7AE',
    skinShadow: '#D5A98D',
    hair: '#232224',
    lip: '#C68579',
  },
];

function shadeHex(hex, amount) {
  const clean = String(hex || '#888888').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '#888888';
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

Page({
  data: {
    lookTitle: '今日虚拟试穿造型',
    portraitUrl: '',
    avatarPresets: AVATAR_PRESETS,
    avatarPreset: 'female-long',
    hasCustomTryOn: true,
    slotPanels: [],
    selectedBoard: [],
    harmony: 88,
    totalWarmth: 8,
    posterPath: '',
    aiProviders: [
      { id: 'google', label: 'Google Gemini (默认)' },
      { id: 'alibaba', label: '阿里云百炼' },
      { id: 'volcengine', label: '火山引擎' },
      { id: 'tencent', label: '腾讯云' },
    ],
    selectedProvider: 'google',
  },

  onShow() {
    this.syncView();
  },

  onReady() {
    this.renderAvatarCanvas();
  },

  syncView() {
    const items = app.globalData.items || [];
    const slots = app.globalData.tryOnSlots || {};
    const slotPanels = PICKER_SLOTS.map((s) => ({
      ...s,
      selectedId: slots[s.key] || '',
      options: items
        .filter((i) => i.category === s.key)
        .map((i) => ({ ...i, glyph: CATEGORY_GLYPH[i.category] || 'ITEM' })),
    })).filter((p) => p.options.length > 0);

    const dressItem = items.find((i) => i.id === slots.dress) || null;
    const boardKeys = [
      { key: 'outerwear', label: '外套' },
      dressItem ? { key: 'dress', label: '连衣裙' } : { key: 'top', label: '上装' },
      { key: 'bottom', label: '下装' },
      { key: 'shoes', label: '鞋履' },
      { key: 'accessory', label: '配饰' },
    ];

    const selectedBoard = boardKeys.map((s) => {
      const found = s.key === 'bottom' && dressItem ? null : items.find((i) => i.id === slots[s.key]);
      return {
        key: s.key,
        label: s.label,
        item: found ? { ...found, glyph: CATEGORY_GLYPH[found.category] || 'ITEM' } : null,
      };
    });

    const chosen = selectedBoard.filter((b) => b.item).map((b) => b.item);
    const totalWarmth = chosen.reduce((sum, i) => sum + Number(i.warmth || 2), 0);
    const neutralCount = chosen.filter((i) => isNeutralHex(i.colorHex)).length;
    const harmony = chosen.length ? Math.min(99, 74 + neutralCount * 6 + (chosen.length >= 3 ? 6 : 0)) : 0;

    this.setData(
      {
        slotPanels,
        selectedBoard,
        totalWarmth,
        harmony,
        hasCustomTryOn: chosen.length > 0,
      },
      () => {
        if (!this.data.portraitUrl) {
          this.renderAvatarCanvas();
        }
      }
    );
  },

  renderAvatarCanvas() {
    if (this.data.portraitUrl) return;
    const query = wx.createSelectorQuery();
    query
      .select('#virtual-avatar-canvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res && res[0] && res[0].node;
        if (!canvas) return;
        const width = res[0].width || 280;
        const height = res[0].height || 420;
        const dpr = wx.getWindowInfo ? wx.getWindowInfo().pixelRatio : 2;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        const ctx = canvas.getContext('2d');
        ctx.scale((width * dpr) / 280, (height * dpr) / 460);

        const items = app.globalData.items || [];
        const slots = app.globalData.tryOnSlots || {};
        const outerwear = items.find((i) => i.id === slots.outerwear) || null;
        const top = items.find((i) => i.id === slots.top) || null;
        const bottom = items.find((i) => i.id === slots.bottom) || null;
        const dress = items.find((i) => i.id === slots.dress) || null;
        const shoes = items.find((i) => i.id === slots.shoes) || null;
        const accessory = items.find((i) => i.id === slots.accessory) || null;

        const preset =
          AVATAR_PRESETS.find((p) => p.id === this.data.avatarPreset) || AVATAR_PRESETS[0];
        const isMale = preset.gender === 'male';
        const shoulderHalf = isMale ? 48 : 41;
        const waistHalf = isMale ? 33 : 27;
        const hipHalf = 36;
        const cx = 140;

        // Default base outfit when no garments selected (white tee + straight jeans + white sneakers)
        const effectiveTop = dress ? null : top || { silhouette: 'tee', colorHex: '#F7F6F3' };
        const effectiveBottom = dress ? null : bottom || { silhouette: 'jeans', colorHex: '#4E6E92' };
        const effectiveShoes = shoes || { silhouette: 'sneakers', colorHex: '#F4F3EF' };

        // Studio backdrop
        const bgGrad = ctx.createRadialGradient(cx, 175, 20, cx, 220, 250);
        bgGrad.addColorStop(0, '#FAF9F7');
        bgGrad.addColorStop(0.7, '#EFECE7');
        bgGrad.addColorStop(1, '#E4DFD8');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, 280, 460);

        // Floor shadow
        ctx.fillStyle = 'rgba(26,24,22,0.14)';
        ctx.beginPath();
        ctx.ellipse(cx, 436, 60, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Back hair
        if (preset.hairStyle === 'long') {
          ctx.fillStyle = preset.hair;
          ctx.beginPath();
          ctx.moveTo(110, 42);
          ctx.quadraticCurveTo(98, 95, 102, 128);
          ctx.lineTo(178, 128);
          ctx.quadraticCurveTo(182, 95, 170, 42);
          ctx.closePath();
          ctx.fill();
        } else if (preset.hairStyle === 'bob') {
          ctx.fillStyle = preset.hair;
          ctx.beginPath();
          ctx.moveTo(108, 42);
          ctx.quadraticCurveTo(100, 74, 108, 98);
          ctx.lineTo(172, 98);
          ctx.quadraticCurveTo(180, 74, 172, 42);
          ctx.closePath();
          ctx.fill();
        }

        // Neck, arms, hands & legs
        ctx.fillStyle = preset.skin;
        ctx.fillRect(cx - 10, 84, 20, 34);

        // Arms
        ctx.beginPath();
        ctx.moveTo(cx - shoulderHalf, 126);
        ctx.lineTo(cx - shoulderHalf - 16, 238);
        ctx.lineTo(cx - shoulderHalf - 6, 240);
        ctx.lineTo(cx - waistHalf - 6, 152);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(cx + shoulderHalf, 126);
        ctx.lineTo(cx + shoulderHalf + 16, 238);
        ctx.lineTo(cx + shoulderHalf + 6, 240);
        ctx.lineTo(cx + waistHalf + 6, 152);
        ctx.closePath();
        ctx.fill();

        // Hands
        ctx.beginPath();
        ctx.ellipse(cx - shoulderHalf - 11, 248, 6.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + shoulderHalf + 11, 248, 6.5, 11, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs
        ctx.fillRect(cx - 30, 284, 14, 138);
        ctx.fillRect(cx + 16, 284, 14, 138);

        // Stylized head & face
        ctx.fillStyle = preset.skin;
        ctx.beginPath();
        ctx.ellipse(cx, 58, 22, 30, 0, 0, Math.PI * 2);
        ctx.fill();

        // Blush
        ctx.fillStyle = 'rgba(227,154,142,0.28)';
        ctx.beginPath();
        ctx.ellipse(cx - 11, 66, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + 11, 66, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes & smile
        ctx.fillStyle = '#2A2422';
        ctx.beginPath();
        ctx.arc(cx - 9, 58, 2.8, 0, Math.PI * 2);
        ctx.arc(cx + 9, 58, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = preset.lip;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - 6, 73);
        ctx.quadraticCurveTo(cx, 77.5, cx + 6, 73);
        ctx.stroke();

        // Front hair crown
        ctx.fillStyle = preset.hair;
        ctx.beginPath();
        ctx.moveTo(cx - 25, 53);
        ctx.quadraticCurveTo(cx - 24, 22, cx, 22);
        ctx.quadraticCurveTo(cx + 24, 22, cx + 25, 53);
        ctx.quadraticCurveTo(cx + 12, 36, cx, 36);
        ctx.quadraticCurveTo(cx - 12, 36, cx - 25, 53);
        ctx.closePath();
        ctx.fill();

        // Bottom garment
        if (effectiveBottom) {
          ctx.fillStyle = effectiveBottom.colorHex || '#4E6E92';
          ctx.strokeStyle = 'rgba(26,24,22,0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          if (effectiveBottom.silhouette === 'skirt') {
            ctx.moveTo(cx - waistHalf, 226);
            ctx.lineTo(cx + waistHalf, 226);
            ctx.lineTo(cx + 50, 366);
            ctx.quadraticCurveTo(cx, 376, cx - 50, 366);
          } else {
            ctx.moveTo(cx - waistHalf, 228);
            ctx.lineTo(cx + waistHalf, 228);
            ctx.lineTo(cx + hipHalf, 266);
            ctx.lineTo(cx + 35, 416);
            ctx.lineTo(cx + 11, 416);
            ctx.lineTo(cx, 286);
            ctx.lineTo(cx - 11, 416);
            ctx.lineTo(cx - 35, 416);
            ctx.lineTo(cx - hipHalf, 266);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Top garment
        if (effectiveTop) {
          const isShort = effectiveTop.silhouette === 'tee';
          ctx.fillStyle = effectiveTop.colorHex || '#F7F6F3';
          ctx.strokeStyle = 'rgba(26,24,22,0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx - 16, 112);
          ctx.quadraticCurveTo(cx, 123, cx + 16, 112);
          ctx.lineTo(cx + shoulderHalf + 1, 124);
          ctx.lineTo(cx + shoulderHalf + (isShort ? 15 : 16), isShort ? 166 : 236);
          ctx.lineTo(cx + shoulderHalf + (isShort ? -2 : 2), isShort ? 174 : 238);
          ctx.lineTo(cx + waistHalf + 4, 154);
          ctx.lineTo(cx + waistHalf + 3, 235);
          ctx.lineTo(cx - waistHalf - 3, 235);
          ctx.lineTo(cx - waistHalf - 4, 154);
          ctx.lineTo(cx - shoulderHalf - (isShort ? -2 : 2), isShort ? 174 : 238);
          ctx.lineTo(cx - shoulderHalf - (isShort ? 15 : 16), isShort ? 166 : 236);
          ctx.lineTo(cx - shoulderHalf - 1, 124);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Dress garment
        if (dress) {
          ctx.fillStyle = dress.colorHex || '#7D9582';
          ctx.strokeStyle = 'rgba(26,24,22,0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx - 16, 112);
          ctx.quadraticCurveTo(cx, 125, cx + 16, 112);
          ctx.lineTo(cx + shoulderHalf, 124);
          ctx.lineTo(cx + shoulderHalf + 12, 166);
          ctx.lineTo(cx + shoulderHalf - 3, 172);
          ctx.lineTo(cx + waistHalf + 2, 154);
          ctx.lineTo(cx + waistHalf, 222);
          ctx.lineTo(cx + 52, 374);
          ctx.quadraticCurveTo(cx, 386, cx - 52, 374);
          ctx.lineTo(cx - waistHalf, 222);
          ctx.lineTo(cx - waistHalf - 2, 154);
          ctx.lineTo(cx - shoulderHalf + 3, 172);
          ctx.lineTo(cx - shoulderHalf - 12, 166);
          ctx.lineTo(cx - shoulderHalf, 124);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Outerwear (open-front coat/blazer showing layered inner top)
        if (outerwear) {
          const isTrench = outerwear.silhouette === 'trench';
          const hemY = isTrench ? 356 : 268;
          const hemHalf = isTrench ? 45 : 36;
          ctx.fillStyle = outerwear.colorHex || '#B89572';
          ctx.strokeStyle = 'rgba(26,24,22,0.22)';
          ctx.lineWidth = 1.2;

          // Left panel
          ctx.beginPath();
          ctx.moveTo(cx - 16, 109);
          ctx.lineTo(cx - shoulderHalf - 4, 122);
          ctx.lineTo(cx - shoulderHalf - 19, 238);
          ctx.lineTo(cx - shoulderHalf - 3, 240);
          ctx.lineTo(cx - waistHalf - 5, 158);
          ctx.lineTo(cx - hemHalf, hemY);
          ctx.lineTo(cx - 10, hemY + 4);
          ctx.lineTo(cx - 12, 170);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Right panel
          ctx.beginPath();
          ctx.moveTo(cx + 16, 109);
          ctx.lineTo(cx + shoulderHalf + 4, 122);
          ctx.lineTo(cx + shoulderHalf + 19, 238);
          ctx.lineTo(cx + shoulderHalf + 3, 240);
          ctx.lineTo(cx + waistHalf + 5, 158);
          ctx.lineTo(cx + hemHalf, hemY);
          ctx.lineTo(cx + 10, hemY + 4);
          ctx.lineTo(cx + 12, 170);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Front-facing pair of shoes
        const shoeBase = effectiveShoes.colorHex || '#F4F3EF';
        const soleColor = effectiveShoes.silhouette === 'loafers' ? shadeHex(shoeBase, -28) : '#D4C8B8';
        [
          [cx - 34, cx - 12],
          [cx + 12, cx + 34],
        ].forEach(([x1, x2]) => {
          ctx.fillStyle = shoeBase;
          ctx.strokeStyle = 'rgba(26,24,22,0.22)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x1 + 4, 418);
          ctx.lineTo(x2 - 4, 418);
          ctx.lineTo(x2, 436);
          ctx.lineTo(x1, 436);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = soleColor;
          ctx.fillRect(x1, 433, x2 - x1, 5);
        });

        // Tote bag accessory held on right hand
        if (accessory) {
          const handX = cx + shoulderHalf + 14;
          const handY = 250;
          const bagColor = accessory.colorHex || '#8C583A';
          ctx.strokeStyle = shadeHex(bagColor, -26);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(handX, handY + 14, 10, Math.PI, 0);
          ctx.stroke();

          ctx.fillStyle = bagColor;
          ctx.strokeStyle = 'rgba(26,24,22,0.22)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(handX - 19, handY + 16);
          ctx.lineTo(handX + 19, handY + 16);
          ctx.lineTo(handX + 23, handY + 60);
          ctx.lineTo(handX - 23, handY + 60);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      });
  },

  onSelectProvider(e) {
    this.setData({ selectedProvider: e.currentTarget.dataset.id });
  },

  onSelectAvatarPreset(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ avatarPreset: id, portraitUrl: '' }, () => {
      this.renderAvatarCanvas();
    });
  },

  onClearPortrait() {
    this.setData({ portraitUrl: '' }, () => {
      this.renderAvatarCanvas();
    });
  },

  onClearAll() {
    app.globalData.tryOnSlots = {
      outerwear: null,
      top: null,
      bottom: null,
      dress: null,
      shoes: null,
      accessory: null,
    };
    this.syncView();
  },

  onChoosePortrait() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ portraitUrl: res.tempFiles[0].tempFilePath });
      },
    });
  },

  onPickSlot(e) {
    const { slot, id } = e.currentTarget.dataset;
    const prev = app.globalData.tryOnSlots || {};
    const nextVal = prev[slot] === id ? null : id;
    const next = Object.assign({}, prev, { [slot]: nextVal });
    if (slot === 'dress' && nextVal) {
      next.top = null;
      next.bottom = null;
    } else if ((slot === 'top' || slot === 'bottom') && nextVal) {
      next.dress = null;
    }
    app.globalData.tryOnSlots = next;
    this.syncView();
  },

  onRandomize() {
    const items = app.globalData.items || [];
    const next = { dress: null };
    ['outerwear', 'top', 'bottom', 'shoes', 'accessory'].forEach((key) => {
      const pool = items.filter((i) => i.category === key);
      next[key] = pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
    });
    app.globalData.tryOnSlots = next;
    this.syncView();
  },

  onTitleInput(e) {
    this.setData({ lookTitle: e.detail.value });
  },

  onSaveOutfit() {
    const itemIds = this.data.selectedBoard.filter((b) => b.item).map((b) => b.item.id);
    app.saveOutfit({
      title: this.data.lookTitle || '今日虚拟试穿',
      itemIds,
      score: this.data.harmony,
    });
    wx.showToast({ title: '已保存搭配方案', icon: 'success' });
  },

  onLogToday() {
    const itemIds = this.data.selectedBoard.filter((b) => b.item).map((b) => b.item.id);
    app.logOutfit({
      title: this.data.lookTitle || '今日虚拟试穿',
      itemIds,
    });
    wx.showToast({ title: '已记录今日 OOTD', icon: 'success' });
  },

  onExportPoster() {
    wx.showLoading({ title: '生成海报中...' });
    const query = wx.createSelectorQuery();
    query
      .select('#ootd-poster-canvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res?.[0]?.node;
        if (!canvas) {
          wx.hideLoading();
          wx.showToast({ title: '画布初始化失败', icon: 'none' });
          return;
        }
        const ctx = canvas.getContext('2d');
        const W = 600;
        const H = 820;
        canvas.width = W;
        canvas.height = H;

        // Warm alabaster editorial background
        ctx.fillStyle = '#F7F5F2';
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(32, 32, W - 64, H - 64);

        ctx.fillStyle = '#1A1816';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('Smart Wardrobe', 64, 96);

        ctx.fillStyle = '#9A6F4B';
        ctx.font = '22px sans-serif';
        ctx.fillText(this.data.lookTitle || '今日 OOTD 搭配', 64, 138);

        ctx.fillStyle = '#4A6B59';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(`色彩和谐度 ${this.data.harmony}% · 保暖 ${this.data.totalWarmth}/18`, 64, 182);

        const chosen = this.data.selectedBoard.filter((b) => b.item);
        chosen.forEach((entry, idx) => {
          const y = 230 + idx * 96;
          ctx.fillStyle = entry.item.colorHex || '#B89572';
          ctx.fillRect(64, y, 68, 68);
          ctx.fillStyle = '#1A1816';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText(entry.item.name, 152, y + 30);
          ctx.fillStyle = '#68625B';
          ctx.font = '20px sans-serif';
          ctx.fillText(`${entry.label} · ${entry.item.colorName}`, 152, y + 60);
        });

        ctx.fillStyle = '#8A837B';
        ctx.font = '18px sans-serif';
        ctx.fillText('AI 智能衣橱 · smartwardrobe-ai.cloud.run', 64, H - 64);

        wx.canvasToTempFilePath({
          canvas,
          success: (out) => {
            wx.hideLoading();
            this.setData({ posterPath: out.tempFilePath });
            wx.saveImageToPhotosAlbum({
              filePath: out.tempFilePath,
              success: () => wx.showToast({ title: '海报已保存到相册', icon: 'success' }),
              fail: () => wx.previewImage({ urls: [out.tempFilePath] }),
            });
          },
          fail: () => {
            wx.hideLoading();
            wx.showToast({ title: '导出失败', icon: 'none' });
          },
        });
      });
  },

  onShareAppMessage() {
    return {
      title: `${this.data.lookTitle}（和谐度 ${this.data.harmony}%）`,
      path: '/pages/tryon/index',
    };
  },

  onShareTimeline() {
    return {
      title: `Smart Wardrobe · ${this.data.lookTitle}`,
    };
  },
});
