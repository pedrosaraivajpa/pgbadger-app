#!/usr/bin/env node
/**
 * Atualiza o script pgBadger empacotado para a versão mais recente.
 * Uso: npm run update:pgbadger
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const URL = 'https://raw.githubusercontent.com/darold/pgbadger/master/pgbadger';
const DEST = path.resolve(__dirname, '..', 'server', 'bin', 'pgbadger');

function getVersion(content) {
  const match = content.match(/our\s+\$VERSION\s*=\s*'([^']+)'/);
  return match ? match[1] : 'desconhecida';
}

function download(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      // Segue redirecionamentos
      if (res.statusCode === 301 || res.statusCode === 302) {
        return download(res.headers.location).then(resolve).catch(reject);
      }

      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode} ao baixar pgBadger`));
      }

      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function main() {
  console.log('🔍 Verificando versão atual...');

  // Versão atual
  let currentVersion = 'não instalado';
  if (fs.existsSync(DEST)) {
    const current = fs.readFileSync(DEST, 'utf-8');
    currentVersion = getVersion(current);
  }
  console.log(`   Versão atual:  ${currentVersion}`);

  console.log('\n⬇️  Baixando versão mais recente do GitHub...');

  let latest;
  try {
    latest = await download(URL);
  } catch (err) {
    console.error(`\n❌ Falha ao baixar: ${err.message}`);
    console.error('   Verifique sua conexão com a internet.');
    process.exit(1);
  }

  const latestVersion = getVersion(latest);
  console.log(`   Versão nova:   ${latestVersion}`);

  if (currentVersion === latestVersion) {
    console.log('\n✅ pgBadger já está na versão mais recente. Nada a fazer.');
    process.exit(0);
  }

  // Garante que o diretório existe
  const dir = path.dirname(DEST);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // Salva o novo arquivo
  fs.writeFileSync(DEST, latest, 'utf-8');

  console.log(`\n✅ pgBadger atualizado: ${currentVersion} → ${latestVersion}`);
  console.log('\n📌 Próximos passos para publicar a atualização:');
  console.log('   git add server/bin/pgbadger');
  console.log(`   git commit -m "chore: update pgbadger ${currentVersion} → ${latestVersion}"`);
  console.log('   git push origin master');
}

main();
