import React, { useEffect, useState } from 'react';
import { Crown, Download, ShieldCheck, Trash2, Check, FileText } from 'lucide-react';
import { formatPrice } from '../i18n/translations.js';

export function AccountComplianceCard({
  user,
  currency = 'CNY',
  itemCount = 0,
  onExportData,
  onEraseData,
  onOpenLegal,
}) {
  const [planInfo, setPlanInfo] = useState({
    defaultPlan: 'free',
    billingActive: false,
    plans: [
      {
        id: 'free',
        name: 'Free 基础版',
        priceCny: 0,
        limits: { wardrobeItems: 50, monthlyAiRecognize: 30, monthlyAiTryOn: 5 },
        features: [
          '最多管理 50 件衣橱单品',
          '每日实时天气与身型偏好穿搭推荐',
          '每月 30 次 AI 衣物识别与 5 次虚拟试穿体验',
        ],
      },
      {
        id: 'pro',
        name: 'Pro 专业造型版',
        priceCny: 29,
        limits: { wardrobeItems: -1, monthlyAiRecognize: 500, monthlyAiTryOn: 80 },
        features: [
          '无限衣橱单品容量与换季归档',
          '优先调用高清 AI 虚拟试穿引擎',
          '全端云同步与多城市商旅打包分析',
        ],
      },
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
    const ok = window.confirm(
      '确定要永久删除你在云端保存的所有衣橱单品、穿搭收藏、每日 OOTD 日记和个人档案吗？此操作不可撤销（建议先点击「导出个人数据」备份）。'
    );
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
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>会员权益与配额</h3>
          </div>
          <span className="score-badge">当前：Free 基础版</span>
        </div>

        <div className="bar-row" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
            <span>衣橱容量使用进度</span>
            <span style={{ color: 'var(--ink-muted)' }}>{itemCount} / {freeLimit} 件</span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${Math.max(4, usagePct)}%`, background: usagePct >= 85 ? 'var(--danger)' : 'var(--sage)' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {planInfo.plans.map((plan) => (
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
                <strong style={{ fontSize: 14 }}>{plan.name}</strong>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600 }}>
                  {plan.priceCny === 0 ? '免费' : `${formatPrice(plan.priceCny, currency)}/月`}
                </span>
              </div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--ink-secondary)' }}>
                {plan.features.slice(0, 3).map((f) => (
                  <li key={f} style={{ display: 'flex', gap: 5 }}>
                    <Check size={13} color="var(--sage)" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 12 }}>
          {planInfo.billingActive
            ? '支持 Stripe 与微信支付订阅升级。'
            : 'Pro 订阅支付通道（Stripe / 微信支付）即将开放，当前可免费体验全部基础能力。'}
        </p>
      </div>

      {/* Privacy, Compliance & GDPR Data Control Card */}
      <div className="insight-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <ShieldCheck size={18} color="var(--sage)" />
            <h3 style={{ fontSize: 16, fontWeight: 600 }}>隐私合规与数据主权 (GDPR)</h3>
          </div>
          <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
            你对自己的衣橱数据拥有完全控制权：可随时查看隐私政策与服务条款、一键打包导出全部 JSON 数据备份，或彻底清除云端个人记录。
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn-ghost" onClick={() => onOpenLegal('privacy')}>
            <FileText size={14} />
            隐私政策
          </button>
          <button type="button" className="btn-ghost" onClick={() => onOpenLegal('terms')}>
            <FileText size={14} />
            服务条款
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
          <button type="button" id="btn-export-data" className="btn-primary" onClick={onExportData}>
            <Download size={14} />
            一键导出个人数据 (JSON)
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
            {erasing ? '清除中...' : '清除我的云端数据'}
          </button>
        </div>
      </div>
    </div>
  );
}
