import React from 'react';
import { X, ShieldCheck } from 'lucide-react';

export function LegalModal({ mode = 'privacy', onClose }) {
  const isPrivacy = mode === 'privacy';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} color="var(--sage)" />
            <h2 className="modal-title" id="legal-modal-title">
              {isPrivacy ? '隐私政策 (Privacy Policy)' : '服务条款 (Terms of Service)'}
            </h2>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
          <p style={{ fontSize: 12, color: 'var(--ink-muted)' }}>生效日期：2027-01-01 · 适用范围：Smart Wardrobe 全球 Web 端与微信小程序</p>

          {isPrivacy ? (
            <>
              <div>
                <strong style={{ color: 'var(--ink)' }}>1. 我们收集的数据</strong>
                <p>仅收集您主动录入的衣橱单品属性、穿搭收藏、每日 OOTD 记录、个人身型偏好档案，以及用于登录鉴权的基础账号标识。</p>
              </div>
              <div>
                <strong style={{ color: 'var(--ink)' }}>2. 图片与 AI 推理处理</strong>
                <p>上传的人像底图与衣物实拍图仅在您主动触发「AI 识别」或「AI 虚拟试穿」时用于推理计算；临时中转图片会在 30 分钟内自动过期清理，不会用于公开展示或向第三方出售。</p>
              </div>
              <div>
                <strong style={{ color: 'var(--ink)' }}>3. 您的隐私权利（GDPR / 全球合规）</strong>
                <p>您可以随时在「偏好洞察 → 隐私合规与数据主权」中一键导出全部个人数据（JSON 格式），或彻底清除名下所有云端衣橱、穿搭收藏、OOTD 日记与偏好档案。</p>
              </div>
            </>
          ) : (
            <>
              <div>
                <strong style={{ color: 'var(--ink)' }}>1. 服务内容</strong>
                <p>Smart Wardrobe 提供智能衣橱管理、天气与身型穿搭推荐、AI 虚拟试穿、穿搭日历记录与偏好洞察服务。</p>
              </div>
              <div>
                <strong style={{ color: 'var(--ink)' }}>2. 内容合规与知识产权</strong>
                <p>您保留对自己上传图片与穿搭记录的所有权，并承诺所上传的人像与服装图片不侵犯他人的肖像权、著作权或其他合法权益。</p>
              </div>
              <div>
                <strong style={{ color: 'var(--ink)' }}>3. 会员配额与免责声明</strong>
                <p>Free 基础版与 Pro 专业造型版的额度以页面公示为准；AI 识别标签与虚拟试穿效果图仅供穿搭决策参考，不构成实际尺码或穿着效果保证。</p>
              </div>
            </>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 22 }}>
          <button type="button" className="btn-primary" onClick={onClose}>
            我已了解
          </button>
        </div>
      </div>
    </div>
  );
}
