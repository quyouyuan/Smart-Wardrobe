import React, { useState, useRef } from 'react';
import { Upload, Sparkles, X, Check } from 'lucide-react';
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

export function AddItemModal({ onClose, onSave }) {
  const fileRef = useRef(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiDone, setAiDone] = useState(false);
  const [form, setForm] = useState({
    name: '燕麦色羊绒针织开衫',
    category: 'top',
    subCategory: '针织衫',
    colorName: '燕麦米',
    colorHex: '#D8CFC2',
    season: 'autumn',
    styleTag: 'minimalist',
    fabric: '精纺山羊绒',
    warmth: 3,
    price: 980,
    silhouette: 'sweater',
    imageUrl: '',
    aiConfidence: 0.96,
  });

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    setAiDone(false);
    try {
      const detected = await analyzeGarmentImage(file);
      setForm((prev) => ({ ...prev, ...detected }));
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
        warmth: Math.min(5, Math.max(1, Number(form.warmth) || 2)),
        price: Math.max(0, Number(form.price) || 0),
        wearCount: 0,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="add-item-title">
        <div className="modal-header">
          <div>
            <h2 className="modal-title" id="add-item-title">AI 智能识别录入</h2>
            <p style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
              上传衣物照片自动提取主色、品类、风格与保暖系数，也可直接编辑入库。
            </p>
          </div>
          <button className="btn-ghost" onClick={onClose} aria-label="关闭">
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
              <div style={{ width: 92, height: 100, background: 'var(--surface)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 6, border: '1px solid var(--border)' }}>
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
                  {aiDone ? `识别完成 · 置信度 ${Math.round(form.aiConfidence * 100)}%` : '点击上传衣物照片'}
                </div>
                <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
                  支持 JPG / PNG / WebP，本地智能裁剪并提取色彩标签，点击可重新更换图片。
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
                    <option key={k} value={k}>{v}</option>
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
                  <option key={s.key} value={s.key}>{s.label}</option>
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
                  <option key={k} value={k}>{v}</option>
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
                  <option key={k} value={k}>{v}</option>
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
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 22 }}>
            <button type="button" className="btn-ghost" onClick={onClose}>取消</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              <Sparkles size={15} />
              {saving ? '保存中...' : '加入我的衣橱'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
