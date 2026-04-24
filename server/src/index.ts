import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { checkPerl } from './services/pgbadger';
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

// Health check — inclui status do Perl
app.get('/api/health', async (_req, res) => {
  try {
    const perlVersion = await checkPerl();
    res.json({ status: 'ok', perl: perlVersion, timestamp: new Date().toISOString() });
  } catch (err: unknown) {
    const error = err as Error;
    res.json({ status: 'degraded', perl: null, perlError: error.message, timestamp: new Date().toISOString() });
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
