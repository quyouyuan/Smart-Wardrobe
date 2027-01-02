import React, { useEffect, useState } from 'react';
import { Crown, Download, ShieldCheck, Trash2, Check, FileText } from 'lucide-react';
import { formatPrice, TRANSLATIONS } from '../i18n/translations.js';

export function AccountComplianceCard({
  user,
  currency = 'CNY',
  locale = 'zh-CN',
  itemCount = 0,
  onExportData,
  onEraseData,
  onOpenLegal,
}) {
  const dict = TRANSLATIONS[locale] || TRANSLATIONS['zh-CN'];
  const tc = dict.compliance;

  const [planInfo, setPlanInfo] = useState({
    defaultPlan: 'free',
    billingActive: false,
    plans: [
      { id: 'free', priceCny: 0, limits: { wardrobeItems: 50, monthlyAiRecognize: 30, monthlyAiTryOn: 5 } },
      { id: 'pro', priceCny: 29, limits: { wardrobeItems: -1, monthlyAiRecognize: 500, monthlyAiTryOn: 80 } },
    ],
  });
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    fetch('/api/plans')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.plans)) setPlanInfo(d);
      })
      .catch(() => {});
  }, []);

  const freeLimit = planInfo.plans.find((p) => p.id === 'free')?.limits?.wardrobeItems || 50;
  const usagePct = Math.min(100, Math.round((itemCount / freeLimit) * 100));

  const handleEraseClick = async () => {
    if (!user) {
      await onEraseData();
      return;
    }
    const ok = window.confirm(tc.eraseConfirm);
    if (!ok) return;
    setErasing(true);
    try {
      await onEraseData();
    } finally {
      setErasing(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginTop: 22 }}>
      {/* Membership & Quota Card */}
      <div className="insight-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Crown size={18} color="var(--accent)" />
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>{tc.membershipTitle}</h3>
          </div>
          <span className="score-badge">{tc.currentPlan}</span>
        </div>

        <div className="bar-row" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
            <span>{tc.quotaProgress}</span>
            <span style={{ color: 'var(--ink-muted)' }}>{tc.itemsCount(itemCount, freeLimit)}</span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${Math.max(4, usagePct)}%`, background: usagePct >= 85 ? 'var(--danger)' : 'var(--sage)' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {planInfo.plans.map((plan) => {
            const localizedName = tc.planNames[plan.id] || plan.name;
            const localizedFeatures = tc.planFeatures[plan.id] || plan.features || [];
            return (
              <div
                key={plan.id}
                style={{
                  background: 'var(--bg)',
                  border: plan.id === 'pro' ? '1px solid var(--accent)' : '1px solid var(--border)',
                  borderRadius: 14,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong style={{ fontSize: 14 }}>{localizedName}</strong>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600 }}>
                    {plan.priceCny === 0 ? tc.freePrice : `${formatPrice(plan.priceCny, currency)}${tc.perMonth}`}
                  </span>
                </div>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--ink-secondary)' }}>
                  {localizedFeatures.slice(0, 3).map((f) => (
                    <li key={f} style={{ display: 'flex', gap: 5 }}>
                      <Check size={13} color="var(--sage)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 12 }}>
          {planInfo.billingActive ? tc.billingActive : tc.billingSoon}
        </p>
      </div>

      {/* Privacy, Compliance & GDPR Data Control Card */}
      <div className="insight-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <ShieldCheck size={18} color="var(--sage)" />
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>{tc.privacyTitle}</h3>
          </div>
          <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>{tc.privacyDesc}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn-ghost" onClick={() => onOpenLegal('privacy')}>
            <FileText size={14} />
            {tc.privacyPolicy}
          </button>
          <button type="button" className="btn-ghost" onClick={() => onOpenLegal('terms')}>
            <FileText size={14} />
            {tc.termsOfService}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
          <button type="button" id="btn-export-data" className="btn-primary" onClick={onExportData}>
            <Download size={14} />
            {tc.exportBtn}
          </button>
          <button
            type="button"
            id="btn-erase-data"
            className="btn-ghost"
            style={{ color: 'var(--danger)' }}
            disabled={erasing}
            onClick={handleEraseClick}
          >
            <Trash2 size={14} />
            {erasing ? tc.erasing : tc.eraseBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
