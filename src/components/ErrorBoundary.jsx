import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected render error',
    };
  }

  componentDidCatch(error) {
    try {
      fetch('/api/telemetry/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'client_error',
          detail: (error?.message || String(error)).slice(0, 140),
        }),
      }).catch(() => {});
    } catch {
      // ignore telemetry error
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f7f5f2',
            padding: 24,
          }}
        >
          <div
            style={{
              maxWidth: 460,
              background: '#ffffff',
              border: '1px solid rgba(26,24,22,0.1)',
              borderRadius: 20,
              padding: 28,
              textAlign: 'center',
            }}
          >
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, marginBottom: 8 }}>
              页面遇到了一点小波动
            </h2>
            <p style={{ fontSize: 13.5, color: '#68625b', marginBottom: 18 }}>
              我们已经自动记录了这次异常，你可以点击下方按钮刷新恢复。
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => window.location.reload()}
            >
              重新加载页面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
