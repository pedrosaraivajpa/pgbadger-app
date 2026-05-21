import { useState, useEffect } from 'react';
import { Home } from './pages/Home';
import { Reports } from './pages/Reports';
import { Report } from './types';
import axios from 'axios';

type Tab = 'home' | 'reports';

interface HealthStatus {
  status: 'ok' | 'degraded' | 'offline';
  perl: string | null;
  pgbadger: string | null;
  perlError?: string;
}

interface UpdateResult {
  from: string;
  to: string;
  updated: boolean;
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [pendingReport, setPendingReport] = useState<Report | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState('');

  const loadHealth = () => {
    axios.get<HealthStatus>('/api/health')
      .then(({ data }) => setHealth(data))
      .catch(() => setHealth({ status: 'offline', perl: null, pgbadger: null }));
  };

  useEffect(() => { loadHealth(); }, []);

  const handleProcessed = (report: Report) => {
    setPendingReport(report);
    setTab('reports');
  };

  const handleUpdate = async () => {
    if (!confirm('Atualizar o pgBadger para a versão mais recente?')) return;
    setUpdating(true);
    setUpdateMsg('');
    try {
      const { data } = await axios.post<{ success: boolean; data: UpdateResult; error?: string }>('/api/pgbadger/update');
      if (data.success) {
        if (data.data.updated) {
          setUpdateMsg(`✅ Atualizado: ${data.data.from} → ${data.data.to}`);
        } else {
          setUpdateMsg(`✅ Já está na versão mais recente (${data.data.to})`);
        }
        loadHealth();
      } else {
        setUpdateMsg(`❌ ${data.error}`);
      }
    } catch {
      setUpdateMsg('❌ Falha ao conectar com o servidor');
    } finally {
      setUpdating(false);
      setTimeout(() => setUpdateMsg(''), 5000);
    }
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

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {pendingReport?.status === 'processing' && (
            <span style={{ fontSize: 12, color: 'var(--warning)' }}>
              ⏳ Processando {pendingReport.logFileName}...
            </span>
          )}

          {/* Versão do pgBadger + botão atualizar */}
          {health?.pgbadger && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                pgBadger {health.pgbadger}
              </span>
              <button
                onClick={handleUpdate}
                disabled={updating}
                title="Atualizar pgBadger para a versão mais recente"
                style={{
                  padding: '3px 10px',
                  background: 'var(--surface2)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: updating ? 'var(--text-muted)' : 'var(--text)',
                  fontSize: 11,
                  cursor: updating ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {updating ? '⏳' : '⬆️ Atualizar'}
              </button>
            </div>
          )}

          {/* Mensagem de resultado da atualização */}
          {updateMsg && (
            <span style={{ fontSize: 12, color: updateMsg.startsWith('✅') ? 'var(--success)' : 'var(--error)' }}>
              {updateMsg}
            </span>
          )}

          {/* Status do Perl */}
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
