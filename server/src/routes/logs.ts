import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { runPgBadger } from '../services/pgbadger';
import { Report, ProcessLogRequest, ApiResponse } from '../types';

const router = Router();

// Diretórios de trabalho
const LOGS_DIR = path.resolve(__dirname, '..', '..', '..', 'logs');
const REPORTS_DIR = path.resolve(__dirname, '..', '..', '..', 'reports');
const REPORTS_DB = path.resolve(__dirname, '..', '..', '..', 'reports', 'reports.json');

// Garante que os diretórios existem
[LOGS_DIR, REPORTS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// Inicializa o arquivo de histórico se não existir
if (!fs.existsSync(REPORTS_DB)) {
  fs.writeFileSync(REPORTS_DB, JSON.stringify([]));
}

// Configuração do multer para upload de logs
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, LOGS_DIR),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${file.originalname}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.log', '.csv', '.gz', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Extensão não permitida: ${ext}. Use .log, .csv, .gz ou .txt`));
    }
  },
});

function loadReports(): Report[] {
  try {
    return JSON.parse(fs.readFileSync(REPORTS_DB, 'utf-8')) as Report[];
  } catch {
    return [];
  }
}

function saveReports(reports: Report[]): void {
  fs.writeFileSync(REPORTS_DB, JSON.stringify(reports, null, 2));
}

// POST /api/logs/process — faz upload e processa o log
router.post(
  '/process',
  upload.single('logFile'),
  async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      res.status(400).json({ success: false, error: 'Nenhum arquivo enviado.' });
      return;
    }

    const { logFormat, prefix } = req.body as ProcessLogRequest;
    const reportId = uuidv4();
    const reportFileName = `report-${reportId}.html`;

    const report: Report = {
      id: reportId,
      logFileName: req.file.originalname,
      reportFileName,
      createdAt: new Date().toISOString(),
      status: 'processing',
    };

    // Salva o relatório com status "processing"
    const reports = loadReports();
    reports.unshift(report);
    saveReports(reports);

    // Responde imediatamente para o cliente não ficar esperando
    res.status(202).json({ success: true, data: report } as ApiResponse<Report>);

    // Processa em background
    try {
      await runPgBadger({
        logFilePath: req.file.path,
        outputDir: REPORTS_DIR,
        outputFileName: reportFileName,
        logFormat: logFormat ?? 'stderr',
        prefix,
      });

      // Atualiza status para "done"
      const updated = loadReports().map((r) =>
        r.id === reportId ? { ...r, status: 'done' as const } : r
      );
      saveReports(updated);
    } catch (err: unknown) {
      const error = err as Error;
      const updated = loadReports().map((r) =>
        r.id === reportId
          ? { ...r, status: 'error' as const, errorMessage: error.message }
          : r
      );
      saveReports(updated);
    } finally {
      // Remove o arquivo de log após processar
      try {
        fs.unlinkSync(req.file.path);
      } catch {
        // ignora erro ao deletar
      }
    }
  }
);

// GET /api/logs/reports — lista todos os relatórios
router.get('/reports', (_req: Request, res: Response): void => {
  const reports = loadReports();
  res.json({ success: true, data: reports } as ApiResponse<Report[]>);
});

// GET /api/logs/reports/:id/status — status de um relatório específico
router.get('/reports/:id/status', (req: Request, res: Response): void => {
  const reports = loadReports();
  const report = reports.find((r) => r.id === req.params['id']);

  if (!report) {
    res.status(404).json({ success: false, error: 'Relatório não encontrado.' });
    return;
  }

  res.json({ success: true, data: report } as ApiResponse<Report>);
});

// DELETE /api/logs/reports/:id — remove um relatório
router.delete('/reports/:id', (req: Request, res: Response): void => {
  const reports = loadReports();
  const report = reports.find((r) => r.id === req.params['id']);

  if (!report) {
    res.status(404).json({ success: false, error: 'Relatório não encontrado.' });
    return;
  }

  // Remove o arquivo HTML se existir
  const htmlPath = path.join(REPORTS_DIR, report.reportFileName);
  if (fs.existsSync(htmlPath)) {
    fs.unlinkSync(htmlPath);
  }

  const updated = reports.filter((r) => r.id !== req.params['id']);
  saveReports(updated);

  res.json({ success: true, data: null });
});

export default router;
