import React from 'react';

type Props = { children: React.ReactNode };
type State = { hasError: boolean; message: string };

export default class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Keep diagnostics local. Do not transmit workspace data or stack traces.
    console.error('Mission OS application error:', error, info.componentStack);
  }

  private reload = () => window.location.reload();

  render() {
    if (this.state.hasError) {
      return <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#111214', color: '#f2f0ed', fontFamily: 'system-ui, sans-serif' }}>
        <section style={{ width: 'min(100%, 520px)', padding: 28, border: '1px solid #38383b', borderRadius: 18, background: '#191a1d' }}>
          <p style={{ color: '#d99b87', letterSpacing: '.12em', fontSize: 12 }}>MISSION OS · RECOVERY</p>
          <h1 style={{ fontSize: 26 }}>The workspace hit an unexpected error.</h1>
          <p style={{ color: '#b5b4b2', lineHeight: 1.6 }}>Your browser may still have locally saved data. Reload the app first. If the problem continues, avoid clearing browser storage and use a previously exported backup if available.</p>
          <details style={{ color: '#aaa', margin: '16px 0' }}><summary>Technical detail</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{this.state.message}</pre></details>
          <button onClick={this.reload} style={{ padding: '11px 16px', borderRadius: 10, border: 0, background: '#d99b87', color: '#171719', fontWeight: 700, cursor: 'pointer' }}>Reload Mission OS</button>
        </section>
      </main>;
    }
    return this.props.children;
  }
}
