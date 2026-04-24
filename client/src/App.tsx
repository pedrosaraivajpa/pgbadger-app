import { useState, useEffect } from 'react';
import { Home } from './pages/Home';
import { Reports } from './pages/Reports';
import { Report } from './types';
import axios from 'axios';

type Tab = 'home' | 'reports';

interface HealthStatus {
  status: 'ok' | 'degraded' | 'offline';
  perl: string | null;
  perlError?: string;
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [pendingReport, setPendingReport] = useState<Report | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    axios.get<HealthStatus>('/api/health')
      .then(({ data }) => setHealth(data))
      .catch(() => setHealth({ status: 'offline', perl: null }));
  }, []);

  const handleProcessed = (report: Report) => {
    setPendingReport(report);
    setTab('reports');
  };

  const healthColor =
    health?.status === 'ok' ? 'var(--success)' :
    health?.status === 'degraded' ? 'var(--error)' :
    'var(--text-muted)';

  const healthLabel =
    health?.status === 'ok' ? `✅ Perl ${health.perl}` :
    health?.status === 'degraded' ? `❌ Perl não encontrado` :
    '⏳ Conectando...';

  const healthTitle =
    health?.perlError ?? (health?.status === 'ok' ? 'Pronto para processar logs' : '');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        gap: 32,
        height: 56,
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}>
        <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--primary)' }}>
          🐘 pgBadger
        </span>

        <nav style={{ display: 'flex', gap: 4 }}>
          {(['home', 'reports'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '6px 16px',
                background: tab === t ? 'var(--primary)' : 'transparent',
                border: 'none',
                borderRadius: 8,
                color: tab === t ? '#fff' : 'var(--text-muted)',
                fontWeight: tab === t ? 600 : 400,
                fontSize: 14,
                transition: 'all 0.15s',
              }}
            >
              {t === 'home' ? '📤 Processar' : '📋 Relatórios'}
            </button>
          ))}
        </nav>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16 }}>
          {pendingReport?.status === 'processing' && (
            <span style={{ fontSize: 12, color: 'var(--warning)' }}>
              ⏳ Processando {pendingReport.logFileName}...
            </span>
          )}
          <span
            title={healthTitle}
            style={{ fontSize: 12, color: healthColor, cursor: healthTitle ? 'help' : 'default' }}
          >
            {healthLabel}
          </span>
        </div>
      </header>

      {/* Aviso se Perl não encontrado */}
      {health?.status === 'degraded' && (
        <div style={{
          background: 'rgba(248,113,113,0.1)',
          borderBottom: '1px solid rgba(248,113,113,0.3)',
          padding: '10px 24px',
          fontSize: 13,
          color: 'var(--error)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}>
          <strong>⚠️ Perl não encontrado.</strong>
          {' '}
          {window.navigator.userAgent.includes('Win')
            ? <>Instale o <a href="https://strawberryperl.com/" target="_blank" rel="noreferrer">Strawberry Perl</a> para processar logs no Windows.</>
            : <>Execute: <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 6px', borderRadius: 4 }}>sudo apt install perl</code> (Linux) ou <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 6px', borderRadius: 4 }}>brew install perl</code> (Mac).</>
          }
        </div>
      )}

      {/* Content */}
      <main style={{ flex: 1, padding: '40px 24px' }}>
        {tab === 'home' && <Home onProcessed={handleProcessed} />}
        {tab === 'reports' && <Reports />}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '12px 24px',
        textAlign: 'center',
        fontSize: 12,
        color: 'var(--text-muted)',
      }}>
        pgBadger Analyzer — pgBadger empacotado, sem instalação adicional
      </footer>
    </div>
  );
}
