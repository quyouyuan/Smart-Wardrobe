import React, { useState, useRef } from 'react';
import { Upload, Sparkles, X, Check, Archive, ArchiveRestore, Trash2 } from 'lucide-react';
import {
  CATEGORY_LABELS,
  SEASON_LABELS,
  STYLE_LABELS,
  COLOR_PALETTE,
  analyzeGarmentImage,
} from '../data/wardrobeData.js';
import { GarmentIllustration } from './GarmentIllustration.jsx';

const SILHOUETTES = [
  { key: 'trench', label: '风衣大衣' },
  { key: 'blazer', label: '西装外套' },
  { key: 'sweater', label: '针织衫' },
  { key: 'shirt', label: '衬衫' },
  { key: 'tee', label: 'T恤' },
  { key: 'trousers', label: '西裤' },
  { key: 'jeans', label: '牛仔裤' },
  { key: 'skirt', label: '半身裙' },
  { key: 'dress', label: '连衣裙' },
  { key: 'loafers', label: '乐福鞋' },
  { key: 'sneakers', label: '运动鞋' },
  { key: 'tote', label: '托特包' },
];

export function AddItemModal({ onClose, onSave, initialItem = null, onDelete = null }) {
  const isEditing = Boolean(initialItem);
  const fileRef = useRef(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiDone, setAiDone] = useState(false);
  const [aiSource, setAiSource] = useState('local');
  const [form, setForm] = useState(
    initialItem
      ? {
          name: initialItem.name || '',
          category: initialItem.category || 'top',
          subCategory: initialItem.subCategory || '',
          colorName: initialItem.colorName || '燕麦米',
          colorHex: initialItem.colorHex || '#D8CFC2',
          season: initialItem.season || 'autumn',
          styleTag: initialItem.styleTag || 'minimalist',
          fabric: initialItem.fabric || '',
          size: initialItem.size || '',
          warmth: Number(initialItem.warmth || 3),
          wearCount: Number(initialItem.wearCount || 0),
          price: Number(initialItem.price || 0),
          archived: Boolean(initialItem.archived),
          notes: initialItem.notes || '',
          silhouette: initialItem.silhouette || 'sweater',
          imageUrl: initialItem.imageUrl || '',
          aiConfidence: Number(initialItem.aiConfidence ?? 0.96),
        }
      : {
          name: '燕麦色羊绒针织开衫',
          category: 'top',
          subCategory: '针织衫',
          colorName: '燕麦米',
          colorHex: '#D8CFC2',
          season: 'autumn',
          styleTag: 'minimalist',
          fabric: '精纺山羊绒',
          size: 'M',
          warmth: 3,
          wearCount: 0,
          price: 980,
          archived: false,
          notes: '',
          silhouette: 'sweater',
          imageUrl: '',
          aiConfidence: 0.96,
        }
  );

  const cpw = form.wearCount > 0 ? Math.round((Number(form.price) || 0) / form.wearCount) : Number(form.price) || 0;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    setAiDone(false);
    setAiSource('local');
    try {
      const detected = await analyzeGarmentImage(file);
      let merged = { ...detected };
      if (detected.imageUrl) {
        try {
          const resp = await fetch('/api/ai/recognize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imageDataUrl: detected.imageUrl, filename: file.name }),
          });
          if (resp.ok) {
            const payload = await resp.json();
            if (payload?.source === 'dashscope' && payload?.result) {
              merged = { ...merged, ...payload.result, imageUrl: detected.imageUrl };
              setAiSource('dashscope');
            }
          }
        } catch {
          // Fall back silently to local analysis
        }
      }
      setForm((prev) => ({
        ...prev,
        ...merged,
        wearCount: isEditing ? prev.wearCount : 0,
        size: isEditing ? prev.size : prev.size,
        archived: isEditing ? prev.archived : false,
        notes: isEditing ? prev.notes : prev.notes,
      }));
      setAiDone(true);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim().slice(0, 80),
        subCategory: (form.subCategory || CATEGORY_LABELS[form.category]).slice(0, 40),
        fabric: (form.fabric || '混纺面料').slice(0, 40),
        size: (form.size || '').trim().slice(0, 24),
        notes: (form.notes || '').trim().slice(0, 300),
        warmth: Math.min(5, Math.max(1, Math.round(Number(form.warmth) || 2))),
        wearCount: Math.min(10000, Math.max(0, Math.round(Number(form.wearCount) || 0))),
        price: Math.max(0, Number(form.price) || 0),
        archived: Boolean(form.archived),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-item-title"
      >
        <div className="modal-header">
          <div>
            <h2 className="modal-title" id="add-item-title">
              {isEditing ? '单品详情与编辑' : 'AI 智能识别录入'}
            </h2>
            <p style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
              {isEditing
                ? initialItem.isDemo
                  ? '当前为精选示例单品，保存修改前请先将示例导入你的云端衣橱。'
                  : `单次穿着成本 ¥${cpw} · 可随时更新属性、校正穿着次数或归档闲置衣物。`
                : '上传衣物照片自动提取主色、品类、风格与保暖系数，也可直接编辑入库。'}
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFile}
          style={{ display: 'none' }}
        />

        <div className="upload-zone" onClick={() => fileRef.current?.click()}>
          {analyzing ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <Sparkles size={24} color="var(--accent)" />
              <strong style={{ fontSize: 14 }}>AI 正在识别衣物颜色与廓形属性...</strong>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 92,
                  height: 100,
                  background: 'var(--surface)',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 6,
                  border: '1px solid var(--border)',
                }}
              >
                <GarmentIllustration
                  silhouette={form.silhouette}
                  colorHex={form.colorHex}
                  imageUrl={form.imageUrl}
                  alt={form.name}
                />
              </div>
              <div style={{ textAlign: 'left', maxWidth: 340 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 14 }}>
                  {aiDone ? <Check size={16} color="var(--sage)" /> : <Upload size={16} color="var(--accent)" />}
                  {aiDone
                    ? `${aiSource === 'google' ? 'Google Gemini AI 识别完成' : aiSource === 'alibaba' ? '阿里云百炼 AI 识别完成' : aiSource === 'local' ? '智能识别完成' : `${aiSource} AI 识别完成`} · 置信度 ${Math.round(form.aiConfidence * 100)}%`
                    : isEditing
                      ? '点击更换衣物照片'
                      : '点击上传衣物照片'}
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
                  支持 JPG / PNG / WebP，本地智能裁剪并提取色彩标签。
                </p>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field full">
              <label htmlFor="item-name">单品名称</label>
              <input
                id="item-name"
                className="form-input"
                value={form.name}
                maxLength={80}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="item-cat">品类</label>
              <select
                id="item-cat"
                className="form-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {Object.entries(CATEGORY_LABELS)
                  .filter(([k]) => k !== 'all')
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="item-sil">廓形模板</label>
              <select
                id="item-sil"
                className="form-select"
                value={form.silhouette}
                onChange={(e) => setForm({ ...form, silhouette: e.target.value })}
              >
                {SILHOUETTES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="item-season">适用季节</label>
              <select
                id="item-season"
                className="form-select"
                value={form.season}
                onChange={(e) => setForm({ ...form, season: e.target.value })}
              >
                {Object.entries(SEASON_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="item-style">风格标签</label>
              <select
                id="item-style"
                className="form-select"
                value={form.styleTag}
                onChange={(e) => setForm({ ...form, styleTag: e.target.value })}
              >
                {Object.entries(STYLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="item-fabric">面料材质</label>
              <input
                id="item-fabric"
                className="form-input"
                value={form.fabric}
                maxLength={40}
                onChange={(e) => setForm({ ...form, fabric: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="item-size">尺码规格</label>
              <input
                id="item-size"
                className="form-input"
                placeholder="例如：S / M / L / EU 40"
                value={form.size}
                maxLength={24}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="item-price">参考价格 (¥)</label>
              <input
                id="item-price"
                type="number"
                min="0"
                max="200000"
                className="form-input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="item-wear">已穿次数校正</label>
              <input
                id="item-wear"
                type="number"
                min="0"
                max="10000"
                className="form-input"
                value={form.wearCount}
                onChange={(e) => setForm({ ...form, wearCount: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label>主色调：{form.colorName}</label>
              <div className="swatch-row">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    className={`swatch-btn ${form.colorHex === c.hex ? 'active' : ''}`}
                    style={{ background: c.hex }}
                    onClick={() => setForm({ ...form, colorName: c.name, colorHex: c.hex })}
                  />
                ))}
              </div>
            </div>

            <div className="form-field full">
              <label htmlFor="item-warmth">保暖指数：{form.warmth} / 5</label>
              <input
                id="item-warmth"
                type="range"
                min="1"
                max="5"
                value={form.warmth}
                onChange={(e) => setForm({ ...form, warmth: Number(e.target.value) })}
              />
            </div>

            <div className="form-field full">
              <label htmlFor="item-notes">护理 / 搭配备注</label>
              <textarea
                id="item-notes"
                rows={2}
                maxLength={300}
                className="form-textarea"
                placeholder="例如：需干洗、肩线略宽适合叠穿高领..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              marginTop: 22,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              {isEditing && (
                <>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setForm((prev) => ({ ...prev, archived: !prev.archived }))}
                  >
                    {form.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                    {form.archived ? '恢复到衣橱' : '归档 / 换季收纳'}
                  </button>
                  {onDelete && !initialItem.isDemo && (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ color: 'var(--danger)' }}
                      onClick={async () => {
                        await onDelete(initialItem);
                        onClose();
                      }}
                    >
                      <Trash2 size={14} />
                      删除
                    </button>
                  )}
                </>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn-ghost" onClick={onClose}>
                取消
              </button>
              <button type="submit" className="btn-primary" disabled={saving || initialItem?.isDemo}>
                <Sparkles size={15} />
                {saving ? '保存中...' : isEditing ? '保存修改' : '加入我的衣橱'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
