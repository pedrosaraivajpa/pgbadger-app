import { useState } from 'react';
import { DropZone } from '../components/DropZone';
import { processLog } from '../services/api';
import { Report } from '../types';

interface HomeProps {
  onProcessed: (report: Report) => void;
}

export function Home({ onProcessed }: HomeProps) {
  const [file, setFile] = useState<File | null>(null);
  const [logFormat, setLogFormat] = useState('stderr');
  const [prefix, setPrefix] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError('');

    try {
      const report = await processLog(file, logFormat, prefix);
      onProcessed(report);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message ?? 'Erro inesperado');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
          🐘 pgBadger Analyzer
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Faça upload do log do PostgreSQL e gere um relatório de análise completo.
          O processamento é feito via Docker — sem instalar nada localmente.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 20 }}>
          <DropZone onFileSelect={setFile} selectedFile={file} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Formato do Log
            </label>
            <select
              value={logFormat}
              onChange={(e) => setLogFormat(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--text)',
                fontSize: 14,
              }}
            >
              <option value="stderr">stderr (padrão)</option>
              <option value="csv">CSV</option>
              <option value="syslog">Syslog</option>
              <option value="jsonlog">JSON Log</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 6, color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Prefix (opcional)
            </label>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="ex: %t [%p]: [%l-1]"
              style={{
                width: '100%',
                padding: '10px 12px',
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                color: 'var(--text)',
                fontSize: 14,
              }}
            />
          </div>
        </div>

        {error && (
          <div style={{
            padding: '12px 16px',
            background: 'rgba(248,113,113,0.1)',
            border: '1px solid rgba(248,113,113,0.3)',
            borderRadius: 'var(--radius)',
            color: 'var(--error)',
            marginBottom: 16,
            fontSize: 13,
          }}>
            ❌ {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!file || loading}
          style={{
            width: '100%',
            padding: '12px',
            background: !file || loading ? 'var(--surface2)' : 'var(--primary)',
            color: !file || loading ? 'var(--text-muted)' : '#fff',
            border: 'none',
            borderRadius: 'var(--radius)',
            fontSize: 15,
            fontWeight: 600,
            transition: 'background 0.2s',
            cursor: !file || loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '⏳ Enviando para processamento...' : '🚀 Processar Log'}
        </button>
      </form>

      <div style={{
        marginTop: 24,
        padding: '16px',
        background: 'var(--surface)',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        fontSize: 13,
        color: 'var(--text-muted)',
      }}>
        <strong style={{ color: 'var(--text)' }}>ℹ️ Como funciona:</strong>
        <ol style={{ marginTop: 8, paddingLeft: 20, lineHeight: 2 }}>
          <li>Selecione o arquivo de log do PostgreSQL</li>
          <li>Escolha o formato correto (geralmente <code>stderr</code>)</li>
          <li>Clique em "Processar Log"</li>
          <li>O pgBadger roda via Docker e gera o relatório HTML</li>
          <li>Acesse o relatório na aba "Relatórios"</li>
        </ol>
      </div>
    </div>
  );
}
