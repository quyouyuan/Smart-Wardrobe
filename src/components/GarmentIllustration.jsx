import React from 'react';

function shadeHex(hex, percent) {
  const clean = (hex || '#888888').replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + percent));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + percent));
  const b = Math.min(255, Math.max(0, (num & 255) + percent));
  return `rgb(${r},${g},${b})`;
}

export function GarmentIllustration({
  silhouette = 'sweater',
  colorHex = '#B89572',
  imageUrl = '',
  alt = '',
  className = '',
  hideShadow = false,
}) {
  if (imageUrl) {
    return <img src={imageUrl} alt={alt} className={`garment-photo ${className}`} />;
  }

  const base = colorHex || '#B89572';
  const dark = shadeHex(base, -26);
  const light = shadeHex(base, 22);
  const stroke = 'rgba(26, 24, 22, 0.22)';

  const renderShape = () => {
    switch (silhouette) {
      case 'trench':
        return (
          <g>
            <path d="M56 26 L76 18 L124 18 L144 26 L166 56 L152 138 L138 136 L142 74 L136 74 L144 198 L104 202 L100 112 L96 202 L56 198 L64 74 L58 74 L62 136 L48 138 L34 56 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <path d="M76 18 L100 62 L124 18" fill={light} stroke={stroke} strokeWidth="1.3" />
            <path d="M72 22 L100 72 L86 80 L64 38 Z" fill={dark} opacity="0.28" />
            <path d="M128 22 L100 72 L114 80 L136 38 Z" fill={dark} opacity="0.28" />
            <rect x="61" y="102" width="78" height="10" rx="2" fill={dark} opacity="0.45" />
            <rect x="93" y="100" width="14" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="1.5" />
            <circle cx="91" cy="84" r="2.6" fill="#2A2622" opacity="0.7" />
            <circle cx="109" cy="84" r="2.6" fill="#2A2622" opacity="0.7" />
            <circle cx="91" cy="128" r="2.6" fill="#2A2622" opacity="0.7" />
            <circle cx="109" cy="128" r="2.6" fill="#2A2622" opacity="0.7" />
          </g>
        );
      case 'blazer':
        return (
          <g>
            <path d="M52 34 L76 22 L124 22 L148 34 L168 78 L154 148 L138 145 L140 86 L136 168 L104 172 L100 96 L96 172 L64 168 L60 86 L62 145 L46 148 L32 78 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <path d="M76 22 L100 84 L124 22 L110 22 L100 58 L90 22 Z" fill={light} opacity="0.25" stroke={stroke} strokeWidth="1.2" />
            <path d="M76 22 L84 62 L72 78 L100 94" fill="none" stroke={stroke} strokeWidth="1.4" />
            <path d="M124 22 L116 62 L128 78 L100 94" fill="none" stroke={stroke} strokeWidth="1.4" />
            <circle cx="100" cy="112" r="3" fill="#2A2622" opacity="0.75" />
            <circle cx="100" cy="132" r="3" fill="#2A2622" opacity="0.75" />
            <line x1="72" y1="138" x2="88" y2="138" stroke={stroke} strokeWidth="1.6" />
            <line x1="112" y1="138" x2="128" y2="138" stroke={stroke} strokeWidth="1.6" />
          </g>
        );
      case 'shirt':
        return (
          <g>
            <path d="M58 34 L82 22 L118 22 L142 34 L164 68 L150 132 L134 128 L136 80 L132 174 L68 174 L64 80 L66 128 L50 132 L36 68 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <path d="M82 22 L100 44 L118 22 L110 18 L100 30 L90 18 Z" fill={light} stroke={stroke} strokeWidth="1.3" />
            <line x1="100" y1="44" x2="100" y2="174" stroke={stroke} strokeWidth="1.2" />
            {[60, 82, 104, 126, 148].map((y) => (
              <circle key={y} cx="100" cy={y} r="2" fill={dark} opacity="0.6" />
            ))}
          </g>
        );
      case 'tee':
        return (
          <g>
            <path d="M62 34 L80 24 Q100 36 120 24 L138 34 L164 64 L144 84 L132 68 L132 168 L68 168 L68 68 L56 84 L36 64 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <path d="M80 24 Q100 40 120 24" fill="none" stroke={dark} strokeWidth="3" opacity="0.35" />
            <line x1="68" y1="160" x2="132" y2="160" stroke={stroke} strokeWidth="1" strokeDasharray="3 3" />
          </g>
        );
      case 'trousers':
        return (
          <g>
            <path d="M64 26 L136 26 L146 196 L112 198 L100 94 L88 198 L54 196 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <rect x="64" y="26" width="72" height="14" rx="1" fill={dark} opacity="0.22" />
            <line x1="100" y1="40" x2="100" y2="94" stroke={stroke} strokeWidth="1.2" />
            <line x1="80" y1="44" x2="73" y2="188" stroke={light} strokeWidth="1.5" opacity="0.45" />
            <line x1="120" y1="44" x2="127" y2="188" stroke={light} strokeWidth="1.5" opacity="0.45" />
            <circle cx="100" cy="33" r="2.2" fill="#2A2622" opacity="0.55" />
          </g>
        );
      case 'jeans':
        return (
          <g>
            <path d="M64 28 L136 28 L142 196 L110 196 L100 90 L90 196 L58 196 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <path d="M64 42 Q78 52 80 68" fill="none" stroke="#E5C07B" strokeWidth="1.2" opacity="0.7" />
            <path d="M136 42 Q122 52 120 68" fill="none" stroke="#E5C07B" strokeWidth="1.2" opacity="0.7" />
            <line x1="64" y1="40" x2="136" y2="40" stroke="#E5C07B" strokeWidth="1.1" opacity="0.6" />
            <line x1="100" y1="40" x2="100" y2="88" stroke="#E5C07B" strokeWidth="1.1" opacity="0.6" />
            <circle cx="100" cy="34" r="2.6" fill="#C9A25E" />
          </g>
        );
      case 'skirt':
        return (
          <g>
            <path d="M72 34 L128 34 L154 184 Q100 196 46 184 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <rect x="72" y="34" width="56" height="11" fill={dark} opacity="0.3" />
            <path d="M88 46 Q92 120 74 184" fill="none" stroke={light} strokeWidth="2.5" opacity="0.38" />
            <path d="M114 46 Q116 118 128 184" fill="none" stroke={dark} strokeWidth="2.5" opacity="0.24" />
          </g>
        );
      case 'dress':
        return (
          <g>
            <path d="M74 22 L126 22 L144 58 L128 66 L122 52 L118 92 L152 194 Q100 206 48 194 L82 92 L78 52 L72 66 L56 58 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <path d="M84 22 Q100 44 116 22" fill="#F7F5F2" stroke={stroke} strokeWidth="1.2" />
            <rect x="81" y="88" width="38" height="8" rx="3" fill={dark} opacity="0.35" />
            <path d="M92 98 Q88 150 76 192" fill="none" stroke={light} strokeWidth="2" opacity="0.35" />
            <path d="M110 98 Q116 148 128 192" fill="none" stroke={dark} strokeWidth="2" opacity="0.22" />
          </g>
        );
      case 'loafers':
        return (
          <g>
            <path d="M26 128 Q42 86 78 96 L112 112 Q154 114 174 134 Q176 148 164 152 L28 152 Q20 144 26 128 Z" fill={base} stroke={stroke} strokeWidth="1.6" />
            <path d="M28 144 L170 144 L166 154 L30 154 Z" fill={dark} opacity="0.65" />
            <path d="M74 97 Q98 112 126 114" fill="none" stroke={light} strokeWidth="2" opacity="0.5" />
            <rect x="88" y="106" width="22" height="9" rx="4" fill={dark} opacity="0.45" />
          </g>
        );
      case 'sneakers':
        return (
          <g>
            <path d="M24 130 Q36 86 68 92 L98 112 L152 120 Q176 124 178 142 L176 152 L24 152 Z" fill={base} stroke={stroke} strokeWidth="1.6" />
            <path d="M24 140 L178 140 L176 152 L24 152 Z" fill="#C8B296" stroke={stroke} strokeWidth="1.2" />
            <path d="M76 98 L90 108 M86 104 L100 112 M96 109 L110 116" stroke={light} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M52 138 L92 116 L108 138 Z" fill={dark} opacity="0.22" />
          </g>
        );
      case 'tote':
        return (
          <g>
            <path d="M74 74 C74 28, 126 28, 126 74" fill="none" stroke={dark} strokeWidth="6" strokeLinecap="round" />
            <path d="M52 74 L148 74 L158 178 Q100 186 42 178 Z" fill={base} stroke={stroke} strokeWidth="1.6" />
            <path d="M54 74 L146 74 L144 92 Q100 98 56 92 Z" fill={dark} opacity="0.22" />
            <circle cx="100" cy="108" r="3" fill="#C9A25E" />
          </g>
        );
      case 'sweater':
      default:
        return (
          <g>
            <path d="M54 36 L78 24 Q100 38 122 24 L146 36 L168 78 L152 146 L136 142 L136 80 L132 172 L68 172 L64 80 L64 142 L48 146 L32 78 Z" fill={base} stroke={stroke} strokeWidth="1.5" />
            <path d="M78 24 Q100 42 122 24" fill="none" stroke={dark} strokeWidth="5" opacity="0.3" />
            <rect x="68" y="158" width="64" height="14" fill={dark} opacity="0.18" />
            {[80, 92, 104, 116].map((x) => (
              <line key={x} x1={x} y1="158" x2={x} y2="172" stroke={stroke} strokeWidth="1" opacity="0.45" />
            ))}
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 200 220" className={`garment-svg ${className}`} role="img" aria-label={alt || silhouette}>
      {!hideShadow && <ellipse cx="100" cy="206" rx="54" ry="6" fill="rgba(26,24,22,0.06)" />}
      {renderShape()}
    </svg>
  );
}
