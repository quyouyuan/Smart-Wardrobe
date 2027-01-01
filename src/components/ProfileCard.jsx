import React, { useEffect, useState } from 'react';
import { User, Check } from 'lucide-react';
import { COLOR_PALETTE, FIT_LABELS, SKIN_TONE_LABELS } from '../data/wardrobeData.js';

const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export function ProfileCard({ prefs, onSave }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    heightCm: prefs.heightCm ?? 168,
    weightKg: prefs.weightKg ?? 56,
    clothingSize: prefs.clothingSize || 'M',
    skinTone: prefs.skinTone || 'neutral',
    fitPreference: prefs.fitPreference || 'regular',
    warmthBias: Number(prefs.warmthBias || 0),
    avoidColors: Array.isArray(prefs.avoidColors) ? prefs.avoidColors : [],
    avoidElements: prefs.avoidElements || '',
  });

  useEffect(() => {
    setForm({
      heightCm: prefs.heightCm ?? 168,
      weightKg: prefs.weightKg ?? 56,
      clothingSize: prefs.clothingSize || 'M',
      skinTone: prefs.skinTone || 'neutral',
      fitPreference: prefs.fitPreference || 'regular',
      warmthBias: Number(prefs.warmthBias || 0),
      avoidColors: Array.isArray(prefs.avoidColors) ? prefs.avoidColors : [],
      avoidElements: prefs.avoidElements || '',
    });
  }, [
    prefs.heightCm,
    prefs.weightKg,
    prefs.clothingSize,
    prefs.skinTone,
    prefs.fitPreference,
    prefs.warmthBias,
    prefs.avoidColors,
    prefs.avoidElements,
  ]);

  const toggleAvoidColor = (name) => {
    setForm((prev) => {
      const exists = prev.avoidColors.includes(name);
      return {
        ...prev,
        avoidColors: exists ? prev.avoidColors.filter((c) => c !== name) : [...prev.avoidColors, name].slice(0, 12),
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        heightCm: Math.min(230, Math.max(100, Math.round(Number(form.heightCm) || 168))),
        weightKg: Math.min(200, Math.max(30, Math.round(Number(form.weightKg) || 56))),
        clothingSize: (form.clothingSize || 'M').slice(0, 16),
        skinTone: form.skinTone,
        fitPreference: form.fitPreference,
        warmthBias: Math.min(5, Math.max(-5, Math.round(Number(form.warmthBias) || 0))),
        avoidColors: form.avoidColors.slice(0, 12),
        avoidElements: (form.avoidElements || '').trim().slice(0, 120),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="insight-card" style={{ marginBottom: 22 }} onSubmit={handleSubmit}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <User size={18} color="var(--accent)" />
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>个人身型与风格档案</h3>
            <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
              保存后将自动参与穿搭推荐的肤色配色、版型、保暖偏好与避雷降权计算。
            </p>
          </div>
        </div>
        <button type="submit" className="btn-primary" disabled={saving}>
          <Check size={14} />
          {saving ? '保存中...' : '保存档案'}
        </button>
      </div>

      <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div className="form-field">
          <label htmlFor="profile-height">身高 (cm)</label>
          <input
            id="profile-height"
            type="number"
            min="100"
            max="230"
            className="form-input"
            value={form.heightCm}
            onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label htmlFor="profile-weight">体重 (kg)</label>
          <input
            id="profile-weight"
            type="number"
            min="30"
            max="200"
            className="form-input"
            value={form.weightKg}
            onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label htmlFor="profile-size">常用尺码</label>
          <select
            id="profile-size"
            className="form-select"
            value={form.clothingSize}
            onChange={(e) => setForm({ ...form, clothingSize: e.target.value })}
          >
            {SIZE_OPTIONS.map((sz) => (
              <option key={sz} value={sz}>{sz}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="profile-skin">肤色冷暖</label>
          <select
            id="profile-skin"
            className="form-select"
            value={form.skinTone}
            onChange={(e) => setForm({ ...form, skinTone: e.target.value })}
          >
            {Object.entries(SKIN_TONE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="profile-fit">偏好版型</label>
          <select
            id="profile-fit"
            className="form-select"
            value={form.fitPreference}
            onChange={(e) => setForm({ ...form, fitPreference: e.target.value })}
          >
            {Object.entries(FIT_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="profile-warmth">体感偏好：{form.warmthBias > 0 ? `偏怕冷 (+${form.warmthBias})` : form.warmthBias < 0 ? `偏怕热 (${form.warmthBias})` : '适中 (0)'}</label>
          <input
            id="profile-warmth"
            type="range"
            min="-3"
            max="3"
            step="1"
            value={form.warmthBias}
            onChange={(e) => setForm({ ...form, warmthBias: Number(e.target.value) })}
          />
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <label style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink-secondary)', display: 'block', marginBottom: 8 }}>
          避雷颜色（选中后将在推荐中降权）
        </label>
        <div className="pill-group">
          {COLOR_PALETTE.map((c) => {
            const active = form.avoidColors.includes(c.name);
            return (
              <button
                key={c.hex}
                type="button"
                className={`filter-pill ${active ? 'active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', fontSize: 12 }}
                onClick={() => toggleAvoidColor(c.name)}
              >
                <span className="color-dot" style={{ background: c.hex, width: 10, height: 10 }} />
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="form-field" style={{ marginTop: 14 }}>
        <label htmlFor="profile-avoid-elements">避雷元素 / 材质关键词（用逗号分隔）</label>
        <input
          id="profile-avoid-elements"
          className="form-input"
          placeholder="例如：亮片, 豹纹, 化纤, 紧身"
          maxLength={120}
          value={form.avoidElements}
          onChange={(e) => setForm({ ...form, avoidElements: e.target.value })}
        />
      </div>
    </form>
  );
}
