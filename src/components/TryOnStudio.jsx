import React, { useRef, useState } from 'react';
import { Camera, Bookmark, CalendarPlus, RefreshCw, Sparkles } from 'lucide-react';
import { GarmentIllustration } from './GarmentIllustration.jsx';
import { isNeutralHex } from '../data/wardrobeData.js';

const SLOT_CONFIG = [
  { key: 'outerwear', label: '外套' },
  { key: 'top', label: '上装' },
  { key: 'bottom', label: '下装' },
  { key: 'shoes', label: '鞋履' },
  { key: 'accessory', label: '配饰' },
];

export function TryOnStudio({ items, selectedIds, onSelectSlot, onRandomize, onSaveOutfit, onLogToday }) {
  const [portraitUrl, setPortraitUrl] = useState('');
  const [lookTitle, setLookTitle] = useState('今日虚拟试穿造型');
  const portraitRef = useRef(null);

  const selectedItems = SLOT_CONFIG.map((slot) => ({
    ...slot,
    item: items.find((i) => i.id === selectedIds[slot.key]) || null,
  })).filter((s) => s.item);

  const totalWarmth = selectedItems.reduce((s, e) => s + Number(e.item.warmth || 2), 0);
  const neutralCount = selectedItems.filter((e) => isNeutralHex(e.item.colorHex)).length;
  const harmony = Math.min(99, selectedItems.length ? 74 + neutralCount * 6 + (selectedItems.length >= 3 ? 6 : 0) : 0);

  const handlePortraitUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPortraitUrl(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="tryon-layout">
      <section className="tryon-stage">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Virtual Try-On Studio
            </span>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 600 }}>{lookTitle}</h3>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input ref={portraitRef} type="file" accept="image/*" onChange={handlePortraitUpload} style={{ display: 'none' }} />
            <button className="btn-ghost" onClick={() => portraitRef.current?.click()}>
              <Camera size={14} />
              {portraitUrl ? '更换底图' : '上传人像底图'}
            </button>
            <button className="btn-ghost" onClick={onRandomize}>
              <RefreshCw size={14} />
              换一组
            </button>
          </div>
        </div>

        <div className="tryon-canvas-grid">
          <div className="tryon-mannequin">
            {portraitUrl ? (
              <img
                src={portraitUrl}
                alt="试穿底图"
                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.92 }}
              />
            ) : (
              <svg viewBox="0 0 220 380" style={{ width: '100%', height: '100%', maxWidth: 210 }} aria-label="试衣人台预览">
                <circle cx="110" cy="46" r="22" fill="#e6dfd7" stroke="rgba(26,24,22,0.12)" />
                <path d="M98 68 L122 68 L126 88 L94 88 Z" fill="#e6dfd7" />
                <path d="M62 96 Q110 80 158 96 L146 210 Q110 218 74 210 Z" fill="#ded6cc" opacity="0.7" />
                <path d="M74 210 L146 210 L138 340 L114 340 L110 250 L106 340 L82 340 Z" fill="#d7cec3" opacity="0.6" />
              </svg>
            )}

            {/* Dynamic layered garment overlays */}
            {selectedIds.top && (
              <div style={{ position: 'absolute', top: 68, width: 142, opacity: portraitUrl ? 0.88 : 1, pointerEvents: 'none' }}>
                <GarmentIllustration
                  silhouette={items.find((i) => i.id === selectedIds.top)?.silhouette}
                  colorHex={items.find((i) => i.id === selectedIds.top)?.colorHex}
                />
              </div>
            )}
            {selectedIds.outerwear && (
              <div style={{ position: 'absolute', top: 60, width: 162, opacity: portraitUrl ? 0.82 : 0.96, pointerEvents: 'none' }}>
                <GarmentIllustration
                  silhouette={items.find((i) => i.id === selectedIds.outerwear)?.silhouette}
                  colorHex={items.find((i) => i.id === selectedIds.outerwear)?.colorHex}
                />
              </div>
            )}
            {selectedIds.bottom && (
              <div style={{ position: 'absolute', top: 185, width: 132, opacity: portraitUrl ? 0.88 : 1, pointerEvents: 'none' }}>
                <GarmentIllustration
                  silhouette={items.find((i) => i.id === selectedIds.bottom)?.silhouette}
                  colorHex={items.find((i) => i.id === selectedIds.bottom)?.colorHex}
                />
              </div>
            )}
            {selectedIds.shoes && (
              <div style={{ position: 'absolute', bottom: 10, width: 76, opacity: 0.95, pointerEvents: 'none' }}>
                <GarmentIllustration
                  silhouette={items.find((i) => i.id === selectedIds.shoes)?.silhouette}
                  colorHex={items.find((i) => i.id === selectedIds.shoes)?.colorHex}
                />
              </div>
            )}
          </div>

          <div className="tryon-layer-board">
            {SLOT_CONFIG.map((slot) => {
              const item = items.find((i) => i.id === selectedIds[slot.key]);
              return (
                <div key={slot.key} className="tryon-slot">
                  <span className="tryon-slot-label">{slot.label}</span>
                  {item ? (
                    <>
                      <GarmentIllustration silhouette={item.silhouette} colorHex={item.colorHex} imageUrl={item.imageUrl} alt={item.name} />
                      <span style={{ fontSize: 11.5, fontWeight: 500 }}>{item.name.slice(0, 8)}</span>
                    </>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>未选择</span>
                  )}
                </div>
              );
            })}
            <div className="tryon-slot" style={{ background: 'var(--surface-soft)' }}>
              <span className="tryon-slot-label">色彩和谐度</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 600, color: 'var(--sage)' }}>
                {harmony}%
              </span>
              <div style={{ display: 'flex', gap: 4 }}>
                {selectedItems.map((e) => (
                  <span key={e.key} className="color-dot" style={{ background: e.item.colorHex }} />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ fontSize: 13, color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span>保暖总值 <strong>{totalWarmth}</strong> / 18</span>
            <span>适宜气温 <strong>{totalWarmth >= 11 ? '8-15°C' : totalWarmth >= 7 ? '15-22°C' : '22-28°C'}</strong></span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn-ghost"
              onClick={() => onLogToday({ title: lookTitle, itemIds: selectedItems.map((e) => e.item.id) })}
            >
              <CalendarPlus size={14} />
              记录为今日 OOTD
            </button>
            <button
              className="btn-primary"
              onClick={() => onSaveOutfit({ title: lookTitle, itemIds: selectedItems.map((e) => e.item.id), score: harmony })}
            >
              <Bookmark size={14} />
              保存搭配方案
            </button>
          </div>
        </div>
      </section>

      <aside className="tryon-picker">
        <div className="form-field">
          <label htmlFor="look-title-input">搭配名称</label>
          <input
            id="look-title-input"
            className="form-input"
            value={lookTitle}
            maxLength={80}
            onChange={(e) => setLookTitle(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--accent)', fontWeight: 500 }}>
          <Sparkles size={14} />
          点击单品实时替换试衣台层叠搭配
        </div>

        {SLOT_CONFIG.map((slot) => {
          const candidates = items.filter((i) => i.category === slot.key);
          if (!candidates.length) return null;
          return (
            <div key={slot.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{slot.label}</span>
                {selectedIds[slot.key] && (
                  <button
                    style={{ fontSize: 12, color: 'var(--ink-muted)' }}
                    onClick={() => onSelectSlot(slot.key, null)}
                  >
                    清空
                  </button>
                )}
              </div>
              <div className="picker-row-items">
                {candidates.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`picker-chip ${selectedIds[slot.key] === item.id ? 'selected' : ''}`}
                    onClick={() => onSelectSlot(slot.key, item.id)}
                  >
                    <GarmentIllustration silhouette={item.silhouette} colorHex={item.colorHex} imageUrl={item.imageUrl} alt={item.name} />
                    <span style={{ fontSize: 11, color: 'var(--ink-secondary)', maxWidth: 76, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.colorName}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </aside>
    </div>
  );
}
