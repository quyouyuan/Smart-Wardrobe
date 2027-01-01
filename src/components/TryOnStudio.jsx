import React, { useEffect, useRef, useState } from 'react';
import { Camera, Bookmark, CalendarPlus, RefreshCw, Sparkles, Wand2, Loader2, AlertCircle } from 'lucide-react';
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
        setPortraitUrl(canvas.toDataURL('image/jpeg', 0.85));
        setAiError('');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiTryOn = async () => {
    setAiError('');
    if (!portraitUrl) {
      setAiError('请先点击右上角「上传人像底图」，上传一张全身或半身人像照片。');
      return;
    }

    const topItem = items.find((i) => i.id === selectedIds.outerwear) || items.find((i) => i.id === selectedIds.top);
    const bottomItem = items.find((i) => i.id === selectedIds.bottom);

    const topImage = topItem?.imageUrl || '';
    const bottomImage = bottomItem?.imageUrl || '';
    if (!topImage && !bottomImage) {
      setAiError('当前选中的单品暂无实拍图片；请先在「智能衣橱」上传至少一件上装或下装实拍图后再生成 AI 效果图。');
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
          personImage: portraitUrl,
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

      // If provider returns synchronous result (e.g. Google Gemini), display immediately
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

        <div className="pill-group" style={{ marginBottom: 14 }}>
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
          <div className="tryon-mannequin">
            {previewMode === 'ai' && aiResultUrl ? (
              <img
                src={aiResultUrl}
                alt="AI 虚拟试穿效果图"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <>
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
              </>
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
