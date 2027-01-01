import React from 'react';

function shadeHex(hex, amount) {
  const clean = (hex || '#888888').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '#888888';
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

export const AVATAR_PRESETS = [
  {
    id: 'female-long',
    label: '虚拟模特 · 长发',
    gender: 'female',
    hairStyle: 'long',
    skin: '#F3D2BD',
    skinShadow: '#DFB49A',
    hair: '#242021',
    hairHighlight: '#463F42',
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
    hairHighlight: '#614A3E',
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
    hairHighlight: '#454348',
    lip: '#C68579',
  },
];

/**
 * Stylized 2.5D fashion virtual character model (non-real illustrated avatar).
 * Matches a clean front-facing full-body studio stance and always renders a
 * complete base outfit (white crewneck tee, straight denim, white sneakers)
 * even when no wardrobe items are selected.
 */
export function VirtualAvatarModel({
  presetId = 'female-long',
  outerwear = null,
  top = null,
  bottom = null,
  dress = null,
  shoes = null,
  accessory = null,
}) {
  const preset = AVATAR_PRESETS.find((p) => p.id === presetId) || AVATAR_PRESETS[0];
  const isMale = preset.gender === 'male';

  const hasCustomTryOn = Boolean(outerwear || top || bottom || dress || shoes || accessory);

  // Default studio base outfit when a slot is empty (inspired by clean white tee + blue jeans + white sneakers)
  const effectiveTop = dress
    ? null
    : top || { silhouette: 'tee', colorHex: '#F7F6F3', name: '基础白T' };
  const effectiveBottom = dress
    ? null
    : bottom || { silhouette: 'jeans', colorHex: '#4E6E92', name: '基础直筒牛仔裤' };
  const effectiveShoes = shoes || { silhouette: 'sneakers', colorHex: '#F4F3EF', name: '基础小白鞋' };

  const shoulderHalf = isMale ? 48 : 41;
  const waistHalf = isMale ? 33 : 27;
  const hipHalf = isMale ? 36 : 36;
  const cx = 140;

  const renderHairBack = () => {
    if (preset.hairStyle === 'long') {
      return (
        <g>
          <path
            d="M110 42 C102 68, 98 106, 102 128 C112 132, 124 128, 128 118 L152 118 C156 128, 168 132, 178 128 C182 106, 178 68, 170 42 Z"
            fill={preset.hair}
          />
          <path
            d="M114 66 C110 92, 110 112, 114 124"
            stroke={preset.hairHighlight}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.45"
            fill="none"
          />
          <path
            d="M166 66 C170 92, 170 112, 166 124"
            stroke={preset.hairHighlight}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.45"
            fill="none"
          />
        </g>
      );
    }
    if (preset.hairStyle === 'bob') {
      return (
        <path
          d="M108 42 C102 62, 101 86, 108 98 C116 102, 124 98, 128 94 L152 94 C156 98, 164 102, 172 98 C179 86, 178 62, 172 42 Z"
          fill={preset.hair}
        />
      );
    }
    return null;
  };

  const renderHairFront = () => {
    if (preset.hairStyle === 'long') {
      return (
        <g>
          <path
            d="M114 54 C112 31, 126 22, 140 22 C156 22, 168 32, 166 54 C162 42, 152 35, 142 36 C130 37, 120 44, 114 54 Z"
            fill={preset.hair}
          />
          <path
            d="M126 28 C134 25, 148 25, 156 30"
            stroke={preset.hairHighlight}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
            fill="none"
          />
        </g>
      );
    }
    if (preset.hairStyle === 'bob') {
      return (
        <g>
          <path
            d="M113 55 C111 32, 125 22, 140 22 C155 22, 169 32, 167 55 C160 40, 150 36, 138 38 C127 39, 120 45, 113 55 Z"
            fill={preset.hair}
          />
          <path
            d="M122 36 C131 44, 142 42, 149 34"
            stroke={preset.hairHighlight}
            strokeWidth="2"
            opacity="0.45"
            fill="none"
          />
        </g>
      );
    }
    return (
      <g>
        <path
          d="M115 52 C113 30, 126 21, 140 21 C155 21, 167 30, 165 52 C160 41, 152 36, 140 36 C128 36, 120 41, 115 52 Z"
          fill={preset.hair}
        />
        <path
          d="M120 35 C128 28, 148 27, 158 34"
          stroke={preset.hairHighlight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.5"
          fill="none"
        />
      </g>
    );
  };

  const renderBottomGarment = () => {
    if (!effectiveBottom) return null;
    const base = effectiveBottom.colorHex || '#4E6E92';
    const dark = shadeHex(base, -26);
    const light = shadeHex(base, 22);
    const stroke = 'rgba(26,24,22,0.18)';

    if (effectiveBottom.silhouette === 'skirt') {
      return (
        <g>
          <path
            d={`M${cx - waistHalf} 226 L${cx + waistHalf} 226 L${cx + 50} 366 Q${cx} 376 ${cx - 50} 366 Z`}
            fill={base}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <rect x={cx - waistHalf} y="226" width={waistHalf * 2} height="9" fill={dark} opacity="0.28" />
          <path d={`M${cx - 14} 236 Q${cx - 18} 302 ${cx - 26} 367`} stroke={light} strokeWidth="2.2" opacity="0.35" fill="none" />
          <path d={`M${cx + 14} 236 Q${cx + 18} 302 ${cx + 26} 367`} stroke={dark} strokeWidth="2.2" opacity="0.22" fill="none" />
          <path d={`M${cx} 236 L${cx} 370`} stroke={light} strokeWidth="1.5" opacity="0.25" />
        </g>
      );
    }

    if (effectiveBottom.silhouette === 'trousers') {
      return (
        <g>
          <path
            d={`M${cx - waistHalf - 1} 226 L${cx + waistHalf + 1} 226 L${cx + hipHalf + 2} 266 L${cx + 39} 418 L${cx + 11} 418 L${cx} 288 L${cx - 11} 418 L${cx - 39} 418 L${cx - hipHalf - 2} 266 Z`}
            fill={base}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <rect x={cx - waistHalf - 1} y="226" width={(waistHalf + 1) * 2} height="10" fill={dark} opacity="0.24" />
          <line x1={cx} y1="236" x2={cx} y2="288" stroke={stroke} strokeWidth="1.1" />
          <line x1={cx - 22} y1="246" x2={cx - 25} y2="410" stroke={light} strokeWidth="1.6" opacity="0.36" />
          <line x1={cx + 22} y1="246" x2={cx + 25} y2="410" stroke={light} strokeWidth="1.6" opacity="0.36" />
          <circle cx={cx} cy="231" r="1.9" fill="#2A2622" opacity="0.55" />
        </g>
      );
    }

    // Default straight jeans
    return (
      <g>
        <path
          d={`M${cx - waistHalf} 228 L${cx + waistHalf} 228 L${cx + hipHalf} 266 L${cx + 34} 414 L${cx + 11} 414 L${cx} 286 L${cx - 11} 414 L${cx - 34} 414 L${cx - hipHalf} 266 Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <rect x={cx - waistHalf} y="228" width={waistHalf * 2} height="9" fill={dark} opacity="0.26" />
        <line x1={cx - waistHalf} y1="237" x2={cx + waistHalf} y2="237" stroke="#D9B97A" strokeWidth="0.9" opacity="0.55" />
        <line x1={cx} y1="237" x2={cx} y2="284" stroke="#D9B97A" strokeWidth="0.9" opacity="0.55" />
        <path d={`M${cx - waistHalf} 240 Q${cx - 20} 249 ${cx - 18} 260`} fill="none" stroke="#D9B97A" strokeWidth="0.9" opacity="0.55" />
        <path d={`M${cx + waistHalf} 240 Q${cx + 20} 249 ${cx + 18} 260`} fill="none" stroke="#D9B97A" strokeWidth="0.9" opacity="0.55" />
        <path d={`M${cx - 23} 280 L${cx - 23} 406`} stroke={light} strokeWidth="6" opacity="0.14" strokeLinecap="round" />
        <path d={`M${cx + 23} 280 L${cx + 23} 406`} stroke={light} strokeWidth="6" opacity="0.14" strokeLinecap="round" />
        <circle cx={cx} cy="232.5" r="2" fill="#C9A25E" />
      </g>
    );
  };

  const renderTopGarment = () => {
    if (!effectiveTop) return null;
    const base = effectiveTop.colorHex || '#F7F6F3';
    const dark = shadeHex(base, -24);
    const light = shadeHex(base, 18);
    const stroke = 'rgba(26,24,22,0.18)';
    const sil = effectiveTop.silhouette || 'tee';

    if (sil === 'tee') {
      return (
        <g>
          <path
            d={`M${cx - 16} 112 Q${cx} 123 ${cx + 16} 112 L${cx + shoulderHalf} 124 L${cx + shoulderHalf + 15} 166 L${cx + shoulderHalf - 2} 174 L${cx + waistHalf + 4} 152 L${cx + waistHalf + 3} 234 Q${cx} 238 ${cx - waistHalf - 3} 234 L${cx - waistHalf - 4} 152 L${cx - shoulderHalf + 2} 174 L${cx - shoulderHalf - 15} 166 L${cx - shoulderHalf} 124 Z`}
            fill={base}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <path
            d={`M${cx - 16} 112 Q${cx} 126 ${cx + 16} 112`}
            fill="none"
            stroke={dark}
            strokeWidth="2.6"
            opacity="0.35"
          />
          <path d={`M${cx - 14} 166 Q${cx} 172 ${cx + 14} 166`} stroke={dark} strokeWidth="1.1" opacity="0.16" fill="none" />
          <path d={`M${cx - 18} 206 Q${cx} 211 ${cx + 18} 206`} stroke={dark} strokeWidth="1.1" opacity="0.14" fill="none" />
        </g>
      );
    }

    if (sil === 'shirt') {
      return (
        <g>
          <path
            d={`M${cx - 15} 110 L${cx + 15} 110 L${cx + shoulderHalf + 1} 124 L${cx + shoulderHalf + 16} 236 L${cx + shoulderHalf + 2} 238 L${cx + waistHalf + 4} 156 L${cx + waistHalf + 3} 236 L${cx - waistHalf - 3} 236 L${cx - waistHalf - 4} 156 L${cx - shoulderHalf - 2} 238 L${cx - shoulderHalf - 16} 236 L${cx - shoulderHalf - 1} 124 Z`}
            fill={base}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <path d={`M${cx - 15} 110 L${cx} 128 L${cx + 15} 110 L${cx + 10} 105 L${cx} 118 L${cx - 10} 105 Z`} fill={light} stroke={stroke} strokeWidth="1.1" />
          <line x1={cx} y1="128" x2={cx} y2="236" stroke={stroke} strokeWidth="1.1" />
          {[144, 164, 184, 204, 224].map((y) => (
            <circle key={y} cx={cx} cy={y} r="1.7" fill={dark} opacity="0.6" />
          ))}
        </g>
      );
    }

    // Sweater / knitwear (long sleeve)
    return (
      <g>
        <path
          d={`M${cx - 16} 111 Q${cx} 122 ${cx + 16} 111 L${cx + shoulderHalf + 2} 124 L${cx + shoulderHalf + 17} 236 L${cx + shoulderHalf + 2} 238 L${cx + waistHalf + 5} 156 L${cx + waistHalf + 4} 236 L${cx - waistHalf - 4} 236 L${cx - waistHalf - 5} 156 L${cx - shoulderHalf - 2} 238 L${cx - shoulderHalf - 17} 236 L${cx - shoulderHalf - 2} 124 Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <path d={`M${cx - 16} 111 Q${cx} 125 ${cx + 16} 111`} fill="none" stroke={dark} strokeWidth="3.6" opacity="0.28" />
        <rect x={cx - waistHalf - 4} y="226" width={(waistHalf + 4) * 2} height="10" fill={dark} opacity="0.18" />
        {[-20, -10, 0, 10, 20].map((dx) => (
          <line key={dx} x1={cx + dx} y1="226" x2={cx + dx} y2="236" stroke={stroke} strokeWidth="0.9" opacity="0.45" />
        ))}
      </g>
    );
  };

  const renderDressGarment = () => {
    if (!dress) return null;
    const base = dress.colorHex || '#7D9582';
    const dark = shadeHex(base, -26);
    const light = shadeHex(base, 22);
    const stroke = 'rgba(26,24,22,0.18)';

    return (
      <g>
        <path
          d={`M${cx - 16} 112 Q${cx} 125 ${cx + 16} 112 L${cx + shoulderHalf} 124 L${cx + shoulderHalf + 12} 166 L${cx + shoulderHalf - 3} 172 L${cx + waistHalf + 2} 154 L${cx + waistHalf} 222 L${cx + 52} 374 Q${cx} 386 ${cx - 52} 374 L${cx - waistHalf} 222 L${cx - waistHalf - 2} 154 L${cx - shoulderHalf + 3} 172 L${cx - shoulderHalf - 12} 166 L${cx - shoulderHalf} 124 Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <rect x={cx - waistHalf} y="218" width={waistHalf * 2} height="7" rx="2" fill={dark} opacity="0.34" />
        <path d={`M${cx - 12} 228 Q${cx - 18} 302 ${cx - 28} 374`} stroke={light} strokeWidth="2.2" opacity="0.34" fill="none" />
        <path d={`M${cx + 14} 228 Q${cx + 20} 302 ${cx + 30} 374`} stroke={dark} strokeWidth="2.2" opacity="0.22" fill="none" />
      </g>
    );
  };

  const renderOuterwearGarment = () => {
    if (!outerwear) return null;
    const base = outerwear.colorHex || '#B89572';
    const dark = shadeHex(base, -28);
    const light = shadeHex(base, 20);
    const stroke = 'rgba(26,24,22,0.22)';
    const isTrench = outerwear.silhouette === 'trench';
    const hemY = isTrench ? 356 : 268;
    const hemHalf = isTrench ? 45 : 36;

    // Open-front coat/blazer so the layered inner top & bottom peek through cleanly!
    return (
      <g>
        {/* Left coat panel + left sleeve */}
        <path
          d={`M${cx - 16} 109 L${cx - shoulderHalf - 4} 122 L${cx - shoulderHalf - 19} 238 L${cx - shoulderHalf - 3} 240 L${cx - waistHalf - 5} 158 L${cx - hemHalf} ${hemY} L${cx - 10} ${hemY + 4} L${cx - 12} 170 L${cx - 16} 109 Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.25"
        />
        {/* Right coat panel + right sleeve */}
        <path
          d={`M${cx + 16} 109 L${cx + shoulderHalf + 4} 122 L${cx + shoulderHalf + 19} 238 L${cx + shoulderHalf + 3} 240 L${cx + waistHalf + 5} 158 L${cx + hemHalf} ${hemY} L${cx + 10} ${hemY + 4} L${cx + 12} 170 L${cx + 16} 109 Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.25"
        />
        {/* Lapels */}
        <path d={`M${cx - 16} 109 L${cx - 12} 172 L${cx - 28} 158 L${cx - 24} 122 Z`} fill={light} opacity="0.32" stroke={stroke} strokeWidth="1" />
        <path d={`M${cx + 16} 109 L${cx + 12} 172 L${cx + 28} 158 L${cx + 24} 122 Z`} fill={light} opacity="0.32" stroke={stroke} strokeWidth="1" />
        {/* Trench details: storm flap, buttons & tied belt ends */}
        {isTrench ? (
          <g>
            <circle cx={cx - 19} cy="196" r="2.2" fill="#2A2622" opacity="0.65" />
            <circle cx={cx + 19} cy="196" r="2.2" fill="#2A2622" opacity="0.65" />
            <circle cx={cx - 19} cy="224" r="2.2" fill="#2A2622" opacity="0.65" />
            <circle cx={cx + 19} cy="224" r="2.2" fill="#2A2622" opacity="0.65" />
            <rect x={cx - waistHalf - 6} y="210" width="22" height="7" rx="2" fill={dark} opacity="0.55" />
            <rect x={cx + waistHalf - 16} y="210" width="22" height="7" rx="2" fill={dark} opacity="0.55" />
          </g>
        ) : (
          <g>
            <circle cx={cx - 17} cy="204" r="2.2" fill="#2A2622" opacity="0.65" />
            <line x1={cx - 30} y1="234" x2={cx - 16} y2="234" stroke={dark} strokeWidth="1.4" opacity="0.55" />
            <line x1={cx + 16} y1="234" x2={cx + 30} y2="234" stroke={dark} strokeWidth="1.4" opacity="0.55" />
          </g>
        )}
      </g>
    );
  };

  const renderShoes = () => {
    const base = effectiveShoes.colorHex || '#F4F3EF';
    const dark = shadeHex(base, -28);
    const stroke = 'rgba(26,24,22,0.22)';
    const isLoafer = effectiveShoes.silhouette === 'loafers';

    return (
      <g>
        {/* Left foot */}
        <path
          d={`M${cx - 31} 418 Q${cx - 22} 412 ${cx - 14} 418 L${cx - 11} 436 Q${cx - 24} 441 ${cx - 37} 436 Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <path d={`M${cx - 37} 433 L${cx - 11} 433 L${cx - 12} 438 L${cx - 36} 438 Z`} fill={isLoafer ? dark : '#D4C8B8'} opacity="0.85" />
        {!isLoafer && (
          <path d={`M${cx - 26} 422 L${cx - 18} 422 M${cx - 27} 426 L${cx - 18} 426`} stroke={dark} strokeWidth="1.1" opacity="0.45" />
        )}

        {/* Right foot */}
        <path
          d={`M${cx + 14} 418 Q${cx + 22} 412 ${cx + 31} 418 L${cx + 37} 436 Q${cx + 24} 441 ${cx + 11} 436 Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <path d={`M${cx + 11} 433 L${cx + 37} 433 L${cx + 36} 438 L${cx + 12} 438 Z`} fill={isLoafer ? dark : '#D4C8B8'} opacity="0.85" />
        {!isLoafer && (
          <path d={`M${cx + 18} 422 L${cx + 26} 422 M${cx + 18} 426 L${cx + 27} 426`} stroke={dark} strokeWidth="1.1" opacity="0.45" />
        )}
      </g>
    );
  };

  const renderAccessory = () => {
    if (!accessory) return null;
    const base = accessory.colorHex || '#8C583A';
    const dark = shadeHex(base, -26);
    const stroke = 'rgba(26,24,22,0.22)';
    const handX = cx + shoulderHalf + 14;
    const handY = 250;

    return (
      <g>
        <path
          d={`M${handX - 10} ${handY + 18} C${handX - 10} ${handY - 6}, ${handX + 10} ${handY - 6}, ${handX + 10} ${handY + 18}`}
          fill="none"
          stroke={dark}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d={`M${handX - 20} ${handY + 18} L${handX + 20} ${handY + 18} L${handX + 24} ${handY + 62} Q${handX} ${handY + 66} ${handX - 24} ${handY + 62} Z`}
          fill={base}
          stroke={stroke}
          strokeWidth="1.2"
        />
        <path
          d={`M${handX - 19} ${handY + 18} L${handX + 19} ${handY + 18} L${handX + 18} ${handY + 26} Q${handX} ${handY + 29} ${handX - 18} ${handY + 26} Z`}
          fill={dark}
          opacity="0.25"
        />
        <circle cx={handX} cy={handY + 34} r="1.8" fill="#D5B26E" />
      </g>
    );
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg
        viewBox="0 0 280 460"
        style={{ width: '100%', height: '100%', maxHeight: 420 }}
        role="img"
        aria-label={hasCustomTryOn ? '虚拟人物试穿模型' : '虚拟人物默认基础模型'}
      >
        <defs>
          <radialGradient id="studioGlow" cx="50%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#FAF9F7" />
            <stop offset="72%" stopColor="#EFECE7" />
            <stop offset="100%" stopColor="#E4DFD8" />
          </radialGradient>
          <linearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={preset.skinShadow} />
            <stop offset="45%" stopColor={preset.skin} />
            <stop offset="100%" stopColor={preset.skinShadow} />
          </linearGradient>
          <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(26,24,22,0.22)" />
            <stop offset="65%" stopColor="rgba(26,24,22,0.08)" />
            <stop offset="100%" stopColor="rgba(26,24,22,0)" />
          </radialGradient>
        </defs>

        {/* Studio cyclorama backdrop */}
        <rect x="0" y="0" width="280" height="460" fill="url(#studioGlow)" />
        <ellipse cx={cx} cy="436" rx="68" ry="12" fill="url(#floorShadow)" />

        {/* Back hair layer */}
        {renderHairBack()}

        {/* Neck & shoulders base skin */}
        <path d={`M${cx - 10} 84 L${cx + 10} 84 L${cx + 13} 118 L${cx - 13} 118 Z`} fill="url(#skinGrad)" />
        <path d={`M${cx - 10} 88 Q${cx} 96 ${cx + 10} 88`} fill={preset.skinShadow} opacity="0.55" />

        {/* Arms & hands (visible below short sleeves / at wrists) */}
        <path
          d={`M${cx - shoulderHalf} 126 L${cx - shoulderHalf - 16} 238 L${cx - shoulderHalf - 6} 240 L${cx - waistHalf - 6} 152 Z`}
          fill="url(#skinGrad)"
        />
        <path
          d={`M${cx + shoulderHalf} 126 L${cx + shoulderHalf + 16} 238 L${cx + shoulderHalf + 6} 240 L${cx + waistHalf + 6} 152 Z`}
          fill="url(#skinGrad)"
        />
        {/* Left & right hands */}
        <ellipse cx={cx - shoulderHalf - 11} cy="248" rx="6.5" ry="11" fill={preset.skin} stroke={preset.skinShadow} strokeWidth="0.8" />
        <ellipse cx={cx + shoulderHalf + 11} cy="248" rx="6.5" ry="11" fill={preset.skin} stroke={preset.skinShadow} strokeWidth="0.8" />

        {/* Legs & ankles (visible under skirts/dresses and above shoes) */}
        <path d={`M${cx - 32} 284 L${cx - 14} 284 L${cx - 17} 422 L${cx - 29} 422 Z`} fill="url(#skinGrad)" />
        <path d={`M${cx + 14} 284 L${cx + 32} 284 L${cx + 29} 422 L${cx + 17} 422 Z`} fill="url(#skinGrad)" />

        {/* Stylized virtual head & face (illustrated non-human avatar) */}
        <g>
          {/* Ears */}
          <ellipse cx={cx - 22} cy="62" rx="3.4" ry="6" fill={preset.skinShadow} />
          <ellipse cx={cx + 22} cy="62" rx="3.4" ry="6" fill={preset.skinShadow} />
          {/* Face contour */}
          <path
            d={`M${cx - 22} 54 C${cx - 22} 35, ${cx - 12} 28, ${cx} 28 C${cx + 12} 28, ${cx + 22} 35, ${cx + 22} 54 C${cx + 22} 72, ${cx + 12} 87, ${cx} 88 C${cx - 12} 87, ${cx - 22} 72, ${cx - 22} 54 Z`}
            fill={preset.skin}
            stroke={preset.skinShadow}
            strokeWidth="0.8"
          />
          {/* Subtle blush */}
          <ellipse cx={cx - 12} cy="66" rx="5.2" ry="2.6" fill="#E39A8E" opacity="0.28" />
          <ellipse cx={cx + 12} cy="66" rx="5.2" ry="2.6" fill="#E39A8E" opacity="0.28" />
          {/* Stylized eyebrows */}
          <path d={`M${cx - 14} 51 Q${cx - 9} 49 ${cx - 4} 51`} stroke={preset.hair} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.78" />
          <path d={`M${cx + 4} 51 Q${cx + 9} 49 ${cx + 14} 51`} stroke={preset.hair} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.78" />
          {/* Stylized eyes with sparkle catchlight */}
          <ellipse cx={cx - 9} cy="58" rx="3.1" ry="2.6" fill="#2A2422" />
          <circle cx={cx - 10} cy="57.2" r="0.9" fill="#FFFFFF" />
          <ellipse cx={cx + 9} cy="58" rx="3.1" ry="2.6" fill="#2A2422" />
          <circle cx={cx + 8} cy="57.2" r="0.9" fill="#FFFFFF" />
          {/* Delicate nose & friendly smile */}
          <path d={`M${cx} 61 L${cx - 1.2} 66 L${cx + 1.2} 66.5`} stroke={preset.skinShadow} strokeWidth="1.1" strokeLinecap="round" fill="none" />
          <path d={`M${cx - 6.5} 73 Q${cx} 77.5 ${cx + 6.5} 73`} stroke={preset.lip} strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </g>

        {/* Front hair layer */}
        {renderHairFront()}

        {/* Clothing layers in anatomical order */}
        {renderBottomGarment()}
        {renderTopGarment()}
        {renderDressGarment()}
        {renderOuterwearGarment()}
        {renderShoes()}
        {renderAccessory()}
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 10,
          bottom: 10,
          padding: '4px 10px',
          borderRadius: 999,
          background: 'rgba(255,255,255,0.88)',
          border: '1px solid rgba(26,24,22,0.08)',
          fontSize: 11,
          color: 'var(--ink-secondary)',
          backdropFilter: 'blur(6px)',
        }}
      >
        {hasCustomTryOn ? '虚拟人物 · 实时试穿中' : '虚拟人物 · 默认基础穿搭'}
      </div>
    </div>
  );
}
