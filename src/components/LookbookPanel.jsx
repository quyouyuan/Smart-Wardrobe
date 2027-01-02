import React from 'react';
import { Bookmark, CalendarPlus, Trash2, Wand2, Sparkles } from 'lucide-react';
import { GarmentIllustration } from './GarmentIllustration.jsx';
import { formatTemp } from '../i18n/translations.js';

export function LookbookPanel({
  outfits,
  items,
  t,
  tempUnit = 'C',
  onTryOn,
  onLogToday,
  onDelete,
  onGoTryOnStudio,
}) {
  const tl = t.lookbook;

  if (!outfits || outfits.length === 0) {
    return (
      <div className="insight-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
        <Bookmark size={28} color="var(--accent)" style={{ marginBottom: 12 }} />
        <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>{tl.emptyTitle}</h3>
        <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginBottom: 18 }}>{tl.emptyDesc}</p>
        <button type="button" className="btn-primary" onClick={onGoTryOnStudio}>
          <Wand2 size={14} />
          <span>{tl.goTryOn}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="outfit-grid">
      {outfits.map((outfit) => {
        const resolvedItems = (outfit.itemIds || [])
          .map((id) => items.find((i) => i.id === id))
          .filter(Boolean);
        const totalWarmth = resolvedItems.reduce((sum, it) => sum + Number(it.warmth || 2), 0);
        const createdDate = outfit.createdAt ? String(outfit.createdAt).slice(0, 10) : '';

        return (
          <article key={outfit.id} className="outfit-card lookbook-card">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600 }}>{outfit.title}</h3>
                  {outfit.isDemo && (
                    <span className="garment-badge" style={{ position: 'static', fontSize: 10.5 }}>
                      {tl.demoTag}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3 }}>
                  {t.occasions[outfit.occasion] || outfit.occasion || t.occasions.commute}
                  {' · '}
                  {t.styles[outfit.styleTag] || outfit.styleTag || t.styles.minimalist}
                  {typeof outfit.tempC === 'number' ? ` · ${formatTemp(outfit.tempC, tempUnit)}` : ''}
                  {createdDate ? ` · ${createdDate}` : ''}
                </div>
              </div>
              <span className="score-badge" style={{ flexShrink: 0 }}>
                <Sparkles size={12} />
                {t.recommend.matchScore(outfit.score || 92)}
              </span>
            </div>

            {outfit.notes && (
              <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{outfit.notes}</p>
            )}

            <div className="outfit-items-strip">
              {resolvedItems.map((item) => (
                <div key={item.id} className="outfit-mini-item">
                  <div className="outfit-mini-box">
                    <GarmentIllustration
                      silhouette={item.silhouette}
                      colorHex={item.colorHex}
                      imageUrl={item.imageUrl}
                      alt={item.name}
                    />
                  </div>
                  <span className="outfit-mini-name">{item.colorName}</span>
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                paddingTop: 12,
                borderTop: '1px solid var(--border)',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                {tl.pieceSummary(resolvedItems.length, totalWarmth)}
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '6px 10px', fontSize: 12 }}
                  onClick={() => onTryOn({ ...outfit, items: resolvedItems })}
                >
                  <Wand2 size={13} />
                  <span>{tl.loadTryOn}</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '6px 11px', fontSize: 12 }}
                  onClick={() => onLogToday({ title: outfit.title, itemIds: resolvedItems.map((i) => i.id) })}
                >
                  <CalendarPlus size={13} />
                  <span>{t.recommend.logTodayBtn}</span>
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ padding: '6px 8px', color: 'var(--danger)' }}
                  onClick={() => onDelete(outfit)}
                  aria-label={`Delete ${outfit.title}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
