import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Bookmark,
  CalendarPlus,
  RefreshCw,
  Sparkles,
  Wand2,
  Loader2,
  AlertCircle,
  RotateCcw,
  Eye,
  UserRound,
} from 'lucide-react';
import { GarmentIllustration } from './GarmentIllustration.jsx';
import { VirtualAvatarModel, AVATAR_PRESETS } from './VirtualAvatarModel.jsx';
import { isNeutralHex } from '../data/wardrobeData.js';

const PICKER_SLOTS = [
  { key: 'outerwear', label: '外套' },
  { key: 'top', label: '上装' },
  { key: 'bottom', label: '下装' },
  { key: 'dress', label: '连衣裙' },
  { key: 'shoes', label: '鞋履' },
  { key: 'accessory', label: '配饰' },
];

/**
 * Serializes an in-DOM SVG element into a PNG data URL on an offscreen canvas
 * so both virtual avatars and illustrated wardrobe items can be submitted to AI try-on.
 */
function svgElementToPngDataUrl(svgEl, width = 512, height = 768) {
  return new Promise((resolve) => {
    if (!svgEl) {
      resolve('');
      return;
    }
    try {
      const clone = svgEl.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const xml = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#F3F1ED';
        ctx.fillRect(0, 0, width, height);
        const scale = Math.min(width / img.width, height / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve('');
      };
      img.src = url;
    } catch {
      resolve('');
    }
  });
}

export function TryOnStudio({
  items,
  selectedIds,
  onSelectSlot,
  onClearAll,
  onRandomize,
  onSaveOutfit,
  onLogToday,
}) {
  const [portraitUrl, setPortraitUrl] = useState('');
  const [showOriginalPortrait, setShowOriginalPortrait] = useState(false);
  const [avatarPreset, setAvatarPreset] = useState('female-long');
  const [lookTitle, setLookTitle] = useState('今日虚拟试穿造型');
  const [aiStatus, setAiStatus] = useState({
    defaultProvider: 'google',
    configured: false,
    providers: [
      { id: 'google', label: 'Google Gemini · 多模态识别与试穿', configured: false },
      { id: 'alibaba', label: '阿里云百炼 · 通义 AI 试衣 (aitryon)', configured: false },
      { id: 'volcengine', label: '火山引擎 · 豆包视觉与 AI 试衣', configured: false },
      { id: 'tencent', label: '腾讯云 · 混元视觉与 AI 试衣', configured: false },
    ],
  });
  const [selectedProvider, setSelectedProvider] = useState('google');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStageText, setAiStageText] = useState('');
  const [aiResultUrl, setAiResultUrl] = useState('');
  const [aiError, setAiError] = useState('');
  const [previewMode, setPreviewMode] = useState('layered'); // 'layered' | 'ai'
  const portraitRef = useRef(null);
  const stageRef = useRef(null);
  const slotBoardRef = useRef(null);
  const pollTimerRef = useRef(null);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setAiStatus(d);
          if (d.defaultProvider) setSelectedProvider(d.defaultProvider);
        }
      })
      .catch(() => {});
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const currentProviderInfo =
    (aiStatus.providers || []).find((p) => p.id === selectedProvider) ||
    { id: selectedProvider, label: 'Google Gemini · 多模态识别与试穿', configured: false };

  const outerwearItem = items.find((i) => i.id === selectedIds.outerwear) || null;
  const topItem = items.find((i) => i.id === selectedIds.top) || null;
  const bottomItem = items.find((i) => i.id === selectedIds.bottom) || null;
  const dressItem = items.find((i) => i.id === selectedIds.dress) || null;
  const shoesItem = items.find((i) => i.id === selectedIds.shoes) || null;
  const accessoryItem = items.find((i) => i.id === selectedIds.accessory) || null;

  // Keep symmetric 5 garment slots + 1 harmony card on the board
  const boardSlots = [
    { key: 'outerwear', label: '外套', item: outerwearItem },
    dressItem
      ? { key: 'dress', label: '连衣裙', item: dressItem }
      : { key: 'top', label: '上装', item: topItem },
    { key: 'bottom', label: '下装', item: dressItem ? null : bottomItem },
    { key: 'shoes', label: '鞋履', item: shoesItem },
    { key: 'accessory', label: '配饰', item: accessoryItem },
  ];

  const selectedItems = PICKER_SLOTS.map((slot) => ({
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
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPortraitUrl(canvas.toDataURL('image/jpeg', 0.88));
        setShowOriginalPortrait(false);
        setPreviewMode('layered');
        setAiError('');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const resolveGarmentImage = async (item, slotKey) => {
    if (!item) return '';
    if (item.imageUrl) return item.imageUrl;
    const svgEl = slotBoardRef.current?.querySelector(`[data-slot-key="${slotKey}"] svg`);
    return svgElementToPngDataUrl(svgEl, 512, 512);
  };

  const handleGenerateAiTryOn = async () => {
    setAiError('');

    const primaryTopSlot = dressItem
      ? { key: 'dress', item: dressItem }
      : outerwearItem
        ? { key: 'outerwear', item: outerwearItem }
        : topItem
          ? { key: 'top', item: topItem }
          : null;
    const primaryBottomSlot = dressItem ? null : bottomItem ? { key: 'bottom', item: bottomItem } : null;

    if (!primaryTopSlot && !primaryBottomSlot) {
      setAiError('请先在右侧至少选择一件上装、外套、连衣裙或下装，再点击生成 AI 试穿效果图。');
      return;
    }

    let personImage = portraitUrl;
    if (!personImage) {
      const avatarSvg = stageRef.current?.querySelector('svg');
      personImage = await svgElementToPngDataUrl(avatarSvg, 560, 920);
    }

    const topImage = primaryTopSlot ? await resolveGarmentImage(primaryTopSlot.item, primaryTopSlot.key) : '';
    const bottomImage = primaryBottomSlot ? await resolveGarmentImage(primaryBottomSlot.item, primaryBottomSlot.key) : '';

    if (!topImage && !bottomImage) {
      setAiError('未能准备衣物预览图，请刷新重试或上传衣物实拍图。');
      return;
    }

    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    setAiLoading(true);
    setAiStageText(`正在提交至「${currentProviderInfo.label}」...`);

    try {
      const res = await fetch('/api/ai/tryon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          personImage,
          topGarmentImage: topImage || undefined,
          bottomGarmentImage: bottomImage || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.taskId) {
        setAiLoading(false);
        setAiStageText('');
        setAiError(data.message || data.error || 'AI 试衣任务提交失败');
        return;
      }

      if (data.status === 'SUCCEEDED' && data.imageUrl) {
        setAiResultUrl(data.imageUrl);
        setPreviewMode('ai');
        setAiLoading(false);
        setAiStageText('');
        return;
      }

      setAiStageText('AI 正在渲染服装版型、褶皱与光影效果...');
      let attempts = 0;
      pollTimerRef.current = setInterval(async () => {
        attempts += 1;
        if (attempts > 30) {
          clearInterval(pollTimerRef.current);
          setAiLoading(false);
          setAiStageText('');
          setAiError('生成超时，请稍后重试。');
          return;
        }
        try {
          const poll = await fetch(`/api/ai/tryon/${data.taskId}?provider=${encodeURIComponent(selectedProvider)}`);
          const task = await poll.json();
          if (task.status === 'SUCCEEDED' && task.imageUrl) {
            clearInterval(pollTimerRef.current);
            setAiResultUrl(task.imageUrl);
            setPreviewMode('ai');
            setAiLoading(false);
            setAiStageText('');
          } else if (task.status === 'FAILED' || task.status === 'CANCELED') {
            clearInterval(pollTimerRef.current);
            setAiLoading(false);
            setAiStageText('');
            setAiError(task.message || '试穿任务生成失败');
          }
        } catch {
          // continue polling
        }
      }, 2000);
    } catch (err) {
      setAiLoading(false);
      setAiStageText('');
      setAiError(err instanceof Error ? err.message : '网络请求失败');
    }
  };

  return (
    <div className="tryon-layout">
      <section className="tryon-stage">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <span style={{ fontSize: 12, color: 'var(--ink-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Virtual Try-On Studio · {currentProviderInfo.configured ? '引擎已就绪' : '待配置密钥'}
            </span>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 600 }}>{lookTitle}</h3>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input ref={portraitRef} type="file" accept="image/*" onChange={handlePortraitUpload} style={{ display: 'none' }} />
            <button type="button" className="btn-ghost" onClick={() => portraitRef.current?.click()}>
              <Camera size={14} />
              {portraitUrl ? '更换底图' : '上传人像底图'}
            </button>
            <button type="button" className="btn-ghost" onClick={onRandomize}>
              <RefreshCw size={14} />
              换一组
            </button>
            {onClearAll && (
              <button
                type="button"
                id="btn-clear-tryon"
                className="btn-ghost"
                onClick={() => {
                  onClearAll();
                  setAiError('');
                }}
              >
                <RotateCcw size={14} />
                清空试穿
              </button>
            )}
            <button
              type="button"
              id="btn-ai-tryon"
              className="btn-accent"
              onClick={handleGenerateAiTryOn}
              disabled={aiLoading}
            >
              {aiLoading ? <Loader2 size={14} /> : <Wand2 size={14} />}
              {aiLoading ? 'AI 生成中...' : 'AI 生成试穿效果图'}
            </button>
          </div>
        </div>

        <div className="pill-group" style={{ marginBottom: 10 }}>
          {(aiStatus.providers || []).map((p) => (
            <button
              key={p.id}
              type="button"
              className={`filter-pill ${selectedProvider === p.id ? 'active' : ''}`}
              style={{ fontSize: 12, padding: '5px 12px' }}
              onClick={() => {
                setSelectedProvider(p.id);
                setAiError('');
              }}
            >
              {p.id === 'google'
                ? 'Google Gemini (默认)'
                : p.id === 'alibaba'
                  ? '阿里云百炼'
                  : p.id === 'volcengine'
                    ? '火山引擎'
                    : '腾讯云'}
              {p.configured ? ' ✓' : ''}
            </button>
          ))}
        </div>

        {/* Virtual Character Model switcher (always available even without real portrait upload) */}
        <div className="pill-group" style={{ marginBottom: 14, alignItems: 'center' }}>
          {AVATAR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`filter-pill ${!portraitUrl && avatarPreset === preset.id ? 'active' : ''}`}
              style={{ fontSize: 11.5, padding: '4px 10px' }}
              onClick={() => {
                setPortraitUrl('');
                setShowOriginalPortrait(false);
                setPreviewMode('layered');
                setAvatarPreset(preset.id);
              }}
            >
              {preset.label}
            </button>
          ))}
          {portraitUrl && (
            <button
              type="button"
              className="filter-pill active"
              style={{ fontSize: 11.5, padding: '4px 10px' }}
              onClick={() => setShowOriginalPortrait((prev) => !prev)}
            >
              <Eye size={12} style={{ marginRight: 4, verticalAlign: '-2px' }} />
              {showOriginalPortrait ? '恢复试穿叠加' : '对比原图'}
            </button>
          )}
        </div>

        {aiResultUrl && (
          <div className="pill-group" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`filter-pill ${previewMode === 'ai' ? 'active' : ''}`}
              onClick={() => setPreviewMode('ai')}
            >
              AI 试穿效果图
            </button>
            <button
              type="button"
              className={`filter-pill ${previewMode === 'layered' ? 'active' : ''}`}
              onClick={() => setPreviewMode('layered')}
            >
              层叠搭配预览
            </button>
          </div>
        )}

        {aiStageText && (
          <div className="demo-banner" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={15} color="var(--accent)" />
              <span>{aiStageText}</span>
            </div>
          </div>
        )}

        {aiError && (
          <div className="auth-alert" role="alert" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertCircle size={15} />
              <span>{aiError}</span>
            </div>
          </div>
        )}

        <div className="tryon-canvas-grid">
          <div className="tryon-mannequin" ref={stageRef}>
            {previewMode === 'ai' && aiResultUrl ? (
              <img
                src={aiResultUrl}
                alt="AI 虚拟试穿效果图"
                style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#EFECE7' }}
              />
            ) : portraitUrl ? (
              <>
                <div
                  style={{
                    position: 'relative',
                    height: '100%',
                    aspectRatio: '3 / 4',
                    maxWidth: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <img
                    src={portraitUrl}
                    alt="用户人像试穿底图"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                      display: 'block',
                    }}
                  />

                  {!showOriginalPortrait && (
                    <>
                      {!dressItem && bottomItem && (
                        <div
                          style={{
                            position: 'absolute',
                            top: bottomItem.silhouette === 'skirt' ? '46%' : '46.5%',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: bottomItem.silhouette === 'skirt' ? '48%' : '57%',
                            opacity: 0.94,
                            pointerEvents: 'none',
                            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.12))',
                          }}
                        >
                          <GarmentIllustration
                            silhouette={bottomItem.silhouette}
                            colorHex={bottomItem.colorHex}
                            imageUrl={bottomItem.imageUrl}
                            alt={bottomItem.name}
                            className="portrait-overlay-garment"
                            hideShadow
                          />
                        </div>
                      )}
                      {!dressItem && topItem && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '20%',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '50%',
                            opacity: 0.94,
                            pointerEvents: 'none',
                            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.12))',
                          }}
                        >
                          <GarmentIllustration
                            silhouette={topItem.silhouette}
                            colorHex={topItem.colorHex}
                            imageUrl={topItem.imageUrl}
                            alt={topItem.name}
                            className="portrait-overlay-garment"
                            hideShadow
                          />
                        </div>
                      )}
                      {dressItem && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '19%',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '58%',
                            opacity: 0.94,
                            pointerEvents: 'none',
                            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.14))',
                          }}
                        >
                          <GarmentIllustration
                            silhouette={dressItem.silhouette}
                            colorHex={dressItem.colorHex}
                            imageUrl={dressItem.imageUrl}
                            alt={dressItem.name}
                            className="portrait-overlay-garment"
                            hideShadow
                          />
                        </div>
                      )}
                      {outerwearItem && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '19.5%',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '50%',
                            opacity: 0.93,
                            pointerEvents: 'none',
                            filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.16))',
                          }}
                        >
                          <GarmentIllustration
                            silhouette={outerwearItem.silhouette}
                            colorHex={outerwearItem.colorHex}
                            imageUrl={outerwearItem.imageUrl}
                            alt={outerwearItem.name}
                            className="portrait-overlay-garment"
                            hideShadow
                          />
                        </div>
                      )}
                      {shoesItem && (
                        <div
                          style={{
                            position: 'absolute',
                            bottom: '3%',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '28%',
                            opacity: 0.96,
                            pointerEvents: 'none',
                          }}
                        >
                          {shoesItem.imageUrl ? (
                            <img
                              src={shoesItem.imageUrl}
                              alt={shoesItem.name}
                              className="portrait-overlay-garment"
                            />
                          ) : (
                            <svg
                              viewBox="0 0 120 42"
                              className="portrait-overlay-garment"
                              role="img"
                              aria-label={shoesItem.name}
                            >
                              {/* Left front-facing shoe */}
                              <path
                                d="M22 10 Q32 4 42 10 L46 31 Q32 37 16 31 Z"
                                fill={shoesItem.colorHex || '#F4F3EF'}
                                stroke="rgba(26,24,22,0.22)"
                                strokeWidth="1.4"
                              />
                              <path
                                d="M16 28 L46 28 L45 34 L17 34 Z"
                                fill={shoesItem.silhouette === 'loafers' ? '#2A2622' : '#D4C8B8'}
                                opacity="0.88"
                              />
                              {shoesItem.silhouette !== 'loafers' && (
                                <path
                                  d="M27 14 L37 14 M26 19 L38 19"
                                  stroke="rgba(26,24,22,0.35)"
                                  strokeWidth="1.3"
                                  strokeLinecap="round"
                                />
                              )}
                              {/* Right front-facing shoe */}
                              <path
                                d="M78 10 Q88 4 98 10 L104 31 Q88 37 74 31 Z"
                                fill={shoesItem.colorHex || '#F4F3EF'}
                                stroke="rgba(26,24,22,0.22)"
                                strokeWidth="1.4"
                              />
                              <path
                                d="M74 28 L104 28 L103 34 L75 34 Z"
                                fill={shoesItem.silhouette === 'loafers' ? '#2A2622' : '#D4C8B8'}
                                opacity="0.88"
                              />
                              {shoesItem.silhouette !== 'loafers' && (
                                <path
                                  d="M83 14 L93 14 M82 19 L94 19"
                                  stroke="rgba(26,24,22,0.35)"
                                  strokeWidth="1.3"
                                  strokeLinecap="round"
                                />
                              )}
                            </svg>
                          )}
                        </div>
                      )}
                      {accessoryItem && (
                        <div
                          style={{
                            position: 'absolute',
                            top: '51%',
                            right: '11%',
                            width: '22%',
                            opacity: 0.95,
                            pointerEvents: 'none',
                            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.14))',
                          }}
                        >
                          <GarmentIllustration
                            silhouette={accessoryItem.silhouette}
                            colorHex={accessoryItem.colorHex}
                            imageUrl={accessoryItem.imageUrl}
                            alt={accessoryItem.name}
                            className="portrait-overlay-garment"
                            hideShadow
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div
                  style={{
                    position: 'absolute',
                    left: 10,
                    right: 10,
                    top: 10,
                    zIndex: 5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.9)',
                      border: '1px solid rgba(26,24,22,0.08)',
                      fontSize: 11,
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    {showOriginalPortrait ? '人像原图' : selectedItems.length ? '人像底图 · 试穿叠加中' : '人像底图（未选单品）'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPortraitUrl('');
                      setShowOriginalPortrait(false);
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: 'rgba(26,24,22,0.78)',
                      color: '#fff',
                      fontSize: 11,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <UserRound size={11} />
                    切回虚拟人物
                  </button>
                </div>
              </>
            ) : (
              <VirtualAvatarModel
                presetId={avatarPreset}
                outerwear={outerwearItem}
                top={topItem}
                bottom={bottomItem}
                dress={dressItem}
                shoes={shoesItem}
                accessory={accessoryItem}
              />
            )}
          </div>

          <div className="tryon-layer-board" ref={slotBoardRef}>
            {boardSlots.map((slot) => (
              <div key={slot.key} className="tryon-slot" data-slot-key={slot.key}>
                <span className="tryon-slot-label">{slot.label}</span>
                {slot.item ? (
                  <>
                    <GarmentIllustration
                      silhouette={slot.item.silhouette}
                      colorHex={slot.item.colorHex}
                      imageUrl={slot.item.imageUrl}
                      alt={slot.item.name}
                    />
                    <span
                      title={slot.item.name}
                      style={{
                        fontSize: 11.5,
                        fontWeight: 500,
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {slot.item.name}
                    </span>
                  </>
                ) : (
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>未选择</span>
                )}
              </div>
            ))}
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
              type="button"
              className="btn-ghost"
              onClick={() => onLogToday({ title: lookTitle, itemIds: selectedItems.map((e) => e.item.id) })}
            >
              <CalendarPlus size={14} />
              记录为今日 OOTD
            </button>
            <button
              type="button"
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
          点击单品实时替换虚拟人物或人像试穿搭配
        </div>

        {PICKER_SLOTS.map((slot) => {
          const candidates = items.filter((i) => i.category === slot.key);
          if (!candidates.length) return null;
          return (
            <div key={slot.key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{slot.label}</span>
                {selectedIds[slot.key] && (
                  <button
                    type="button"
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
