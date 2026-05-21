import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import https from 'https';
import { checkPerl, getPgBadgerVersion } from './services/pgbadger';
import logsRouter from './routes/logs';

const app = express();
const PORT = process.env['PORT'] ?? 3333;

// Diretório de relatórios gerados
const REPORTS_DIR = path.resolve(__dirname, '..', '..', 'reports');

// Em produção, serve o frontend buildado
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

app.use(cors());
app.use(express.json());

// Serve os relatórios HTML gerados pelo pgBadger
app.use('/reports', express.static(REPORTS_DIR));

// Serve o frontend em produção
if (fs.existsSync(PUBLIC_DIR)) {
  app.use(express.static(PUBLIC_DIR));
  app.get('/', (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });
}

// Rotas da API
app.use('/api/logs', logsRouter);

const PGBADGER_BIN = path.resolve(__dirname, '..', 'bin', 'pgbadger');
const PGBADGER_URL = 'https://raw.githubusercontent.com/darold/pgbadger/master/pgbadger';

function downloadFile(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadFile(res.headers.location!).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
      res.on('error', reject);
    }).on('error', reject);
  });
}

// Health check — inclui status do Perl e versão do pgBadger
app.get('/api/health', async (_req, res) => {
  try {
    const perlVersion = await checkPerl();
    const pgbadgerVersion = getPgBadgerVersion();
    res.json({ status: 'ok', perl: perlVersion, pgbadger: pgbadgerVersion, timestamp: new Date().toISOString() });
  } catch (err: unknown) {
    const error = err as Error;
    res.json({ status: 'degraded', perl: null, pgbadger: getPgBadgerVersion(), perlError: error.message, timestamp: new Date().toISOString() });
  }
});

// POST /api/pgbadger/update — atualiza o script pgBadger
app.post('/api/pgbadger/update', async (_req, res) => {
  try {
    const currentVersion = getPgBadgerVersion();
    const content = await downloadFile(PGBADGER_URL);

    const match = content.match(/our\s+\$VERSION\s*=\s*'([^']+)'/);
    const newVersion = match ? match[1] : 'desconhecida';

    fs.writeFileSync(PGBADGER_BIN, content, 'utf-8');

    // chmod no Linux/Mac
    if (process.platform !== 'win32') {
      try { fs.chmodSync(PGBADGER_BIN, 0o755); } catch { /* ignora */ }
    }

    res.json({
      success: true,
      data: { from: currentVersion, to: newVersion, updated: currentVersion !== newVersion },
    });
  } catch (err: unknown) {
    const error = err as Error;
    res.status(500).json({ success: false, error: `Falha ao atualizar: ${error.message}` });
  }
});

// Inicia o servidor
async function bootstrap(): Promise<void> {
  console.log('🔍 Verificando Perl...');

  try {
    const version = await checkPerl();
    console.log(`✅ Perl ${version} encontrado.`);
  } catch (err: unknown) {
    const error = err as Error;
    console.error(`❌ ${error.message}`);
    console.error('O servidor iniciará, mas o processamento de logs não funcionará sem o Perl.');
  }

  // Garante que os diretórios necessários existem
  [REPORTS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });

  app.listen(PORT, () => {
    console.log(`\n🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log(`📊 Acesse a interface em http://localhost:${PORT}\n`);
  });
}

bootstrap();
