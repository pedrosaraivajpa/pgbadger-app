import { useEffect, useState, useCallback } from 'react';
import { fetchReports, fetchReportStatus, deleteReport } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { Report } from '../types';

export function Reports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await fetchReports();
      setReports(data);
    } catch {
      // silencia erro de listagem
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Polling para relatórios em processamento
  useEffect(() => {
    const processing = reports.filter((r) => r.status === 'processing');
    if (processing.length === 0) return;

    const interval = setInterval(async () => {
      const updated = await Promise.all(
        reports.map(async (r) => {
          if (r.status !== 'processing') return r;
          try {
            return await fetchReportStatus(r.id);
          } catch {
            return r;
          }
        })
      );
      setReports(updated);
    }, 3000);

    return () => clearInterval(interval);
  }, [reports]);

  const handleDelete = async (id: string) => {
    if (!confirm('Remover este relatório?')) return;
    await deleteReport(id);
    setReports((prev) => prev.filter((r) => r.id !== id));
  };

  const handleOpen = (report: Report) => {
    window.open(`/reports/${report.reportFileName}`, '_blank');
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
        ⏳ Carregando relatórios...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700 }}>📋 Relatórios Gerados</h2>
        <button
          onClick={load}
          style={{
            padding: '8px 16px',
            background: 'var(--surface2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            color: 'var(--text)',
            fontSize: 13,
          }}
        >
          🔄 Atualizar
        </button>
      </div>

      {reports.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 24px',
          background: 'var(--surface)',
          borderRadius: 'var(--radius)',
          border: '1px solid var(--border)',
          color: 'var(--text-muted)',
        }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
          <p>Nenhum relatório ainda.</p>
          <p style={{ fontSize: 12, marginTop: 4 }}>Faça upload de um log na aba "Processar".</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reports.map((report) => (
            <div
              key={report.id}
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  🗒️ {report.logFileName}
                </p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {new Date(report.createdAt).toLocaleString('pt-BR')}
                </p>
                {report.status === 'error' && report.errorMessage && (
                  <p style={{ fontSize: 12, color: 'var(--error)', marginTop: 4 }}>
                    {report.errorMessage}
                  </p>
                )}
              </div>

              <StatusBadge status={report.status} />

              <div style={{ display: 'flex', gap: 8 }}>
                {report.status === 'done' && (
                  <button
                    onClick={() => handleOpen(report)}
                    style={{
                      padding: '8px 14px',
                      background: 'var(--primary)',
                      border: 'none',
                      borderRadius: 8,
                      color: '#fff',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    🔍 Abrir
                  </button>
                )}
                <button
                  onClick={() => handleDelete(report.id)}
                  style={{
                    padding: '8px 14px',
                    background: 'rgba(248,113,113,0.1)',
                    border: '1px solid rgba(248,113,113,0.3)',
                    borderRadius: 8,
                    color: 'var(--error)',
                    fontSize: 13,
                  }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
