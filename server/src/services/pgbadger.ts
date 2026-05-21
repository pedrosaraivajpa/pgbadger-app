import { execFile } from 'child_process';
import path from 'path';
import fs from 'fs';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

// Caminho do script pgBadger empacotado junto com a aplicação
const PGBADGER_SCRIPT = path.resolve(__dirname, '..', '..', 'bin', 'pgbadger');

export interface PgBadgerOptions {
  logFilePath: string;
  outputDir: string;
  outputFileName: string;
  logFormat?: 'stderr' | 'syslog' | 'csv' | 'jsonlog';
  prefix?: string;
}

/**
 * Detecta o executável Perl disponível no sistema.
 * Ordem de preferência: perl → perl5 → Strawberry Perl (Windows)
 */
async function findPerl(): Promise<string> {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Strawberry\\perl\\bin\\perl.exe',
          'C:\\Perl64\\bin\\perl.exe',
          'C:\\Perl\\bin\\perl.exe',
          'perl',
        ]
      : ['perl', 'perl5'];

  for (const candidate of candidates) {
    try {
      await execFileAsync(candidate, ['--version']);
      return candidate;
    } catch {
      // tenta o próximo
    }
  }

  throw new Error(
    process.platform === 'win32'
      ? 'Perl não encontrado. Instale o Strawberry Perl em https://strawberryperl.com/'
      : 'Perl não encontrado. Instale com: sudo apt install perl  (ou brew install perl no Mac)'
  );
}

/**
 * Lê a versão do pgBadger empacotado.
 */
export function getPgBadgerVersion(): string {
  try {
    const content = fs.readFileSync(PGBADGER_SCRIPT, 'utf-8');
    const match = content.match(/our\s+\$VERSION\s*=\s*'([^']+)'/);
    return match ? match[1] : 'desconhecida';
  } catch {
    return 'não encontrado';
  }
}

/**
 * Verifica se o Perl está disponível e retorna a versão.
 */
export async function checkPerl(): Promise<string> {
  const perl = await findPerl();
  const { stdout } = await execFileAsync(perl, ['--version']);
  const match = stdout.match(/v(\d+\.\d+\.\d+)/);
  return match ? match[1] : 'desconhecida';
}

/**
 * Executa o pgBadger empacotado usando o Perl do sistema.
 */
export async function runPgBadger(options: PgBadgerOptions): Promise<void> {
  const {
    logFilePath,
    outputDir,
    outputFileName,
    logFormat = 'stderr',
    prefix,
  } = options;

  if (!fs.existsSync(PGBADGER_SCRIPT)) {
    throw new Error(`Script pgBadger não encontrado em: ${PGBADGER_SCRIPT}`);
  }

  // Garante permissão de leitura no script (necessário no Linux/Mac)
  if (process.platform !== 'win32') {
    try {
      fs.chmodSync(PGBADGER_SCRIPT, 0o755);
    } catch {
      // ignora se não tiver permissão para chmod
    }
  }

  if (!fs.existsSync(logFilePath)) {
    throw new Error(`Arquivo de log não encontrado: ${logFilePath}`);
  }

  const outputPath = path.join(outputDir, outputFileName);

  const perl = await findPerl();

  const args = [
    PGBADGER_SCRIPT,
    '--format', logFormat,
    '--outfile', outputPath,
    '--quiet',
  ];

  if (prefix) {
    args.push('--prefix', prefix);
  }

  args.push(logFilePath);

  try {
    await execFileAsync(perl, args, {
      maxBuffer: 512 * 1024 * 1024, // 512MB para logs grandes
    });
  } catch (err: unknown) {
    const error = err as { stderr?: string; stdout?: string; message?: string };
    const detail = error.stderr ?? error.stdout ?? error.message ?? 'erro desconhecido';
    throw new Error(`Falha ao executar pgBadger: ${detail}`);
  }
}
