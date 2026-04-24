/**
 * Gera um arquivo de log PostgreSQL realista no formato stderr
 * para testar o pgBadger Analyzer.
 */

const fs = require('fs');
const path = require('path');

const OUTPUT = path.join(__dirname, 'postgresql-2026-04-24.log');

// Queries simuladas — mix de rápidas, lentas e com erros
const queries = [
  { sql: 'SELECT id, name, email FROM users WHERE id = $1', duration: 0.5, params: 'parameters: $1 = \'42\'' },
  { sql: 'SELECT * FROM orders WHERE customer_id = $1 AND status = $2', duration: 1.2, params: 'parameters: $1 = \'1001\', $2 = \'pending\'' },
  { sql: 'INSERT INTO audit_log (user_id, action, created_at) VALUES ($1, $2, NOW())', duration: 0.8, params: 'parameters: $1 = \'42\', $2 = \'login\'' },
  { sql: 'UPDATE users SET last_login = NOW() WHERE id = $1', duration: 0.3, params: 'parameters: $1 = \'42\'' },
  { sql: 'SELECT p.id, p.name, p.price, c.name AS category FROM products p JOIN categories c ON p.category_id = c.id WHERE p.active = true ORDER BY p.name', duration: 45.2, params: '' },
  { sql: 'SELECT COUNT(*) FROM orders WHERE created_at >= $1 AND created_at < $2', duration: 120.5, params: 'parameters: $1 = \'2026-04-01\', $2 = \'2026-04-24\'' },
  { sql: 'SELECT u.id, u.name, SUM(o.total) as total_spent FROM users u LEFT JOIN orders o ON u.id = o.customer_id GROUP BY u.id, u.name ORDER BY total_spent DESC LIMIT 100', duration: 890.3, params: '' },
  { sql: 'DELETE FROM sessions WHERE expires_at < NOW()', duration: 15.7, params: '' },
  { sql: 'SELECT * FROM products WHERE name ILIKE $1', duration: 2300.1, params: 'parameters: $1 = \'%notebook%\'' },
  { sql: 'SELECT id FROM users WHERE email = $1', duration: 0.4, params: 'parameters: $1 = \'user@example.com\'' },
  { sql: 'UPDATE inventory SET quantity = quantity - $1 WHERE product_id = $2', duration: 1.1, params: 'parameters: $1 = \'1\', $2 = \'555\'' },
  { sql: 'SELECT * FROM reports WHERE generated_at > $1 ORDER BY generated_at DESC', duration: 5400.8, params: 'parameters: $1 = \'2026-01-01\'' },
  { sql: 'INSERT INTO orders (customer_id, total, status, created_at) VALUES ($1, $2, $3, NOW())', duration: 1.9, params: 'parameters: $1 = \'1001\', $2 = \'299.90\', $3 = \'pending\'' },
  { sql: 'SELECT id, title, content FROM posts WHERE published = true AND author_id = $1', duration: 3.2, params: 'parameters: $1 = \'7\'' },
  { sql: 'VACUUM ANALYZE users', duration: 12000.0, params: '' },
];

const errors = [
  'ERROR:  duplicate key value violates unique constraint "users_email_key"',
  'DETAIL:  Key (email)=(duplicate@example.com) already exists.',
  'ERROR:  relation "old_table" does not exist',
  'ERROR:  canceling statement due to conflict with recovery',
  'ERROR:  deadlock detected',
  'DETAIL:  Process 12345 waits for ShareLock on transaction 9876; blocked by process 67890.',
  'ERROR:  value too long for type character varying(255)',
  'ERROR:  permission denied for table sensitive_data',
  'ERROR:  syntax error at or near "SELCT"',
  'ERROR:  connection to server at "10.0.0.5", port 5432 failed: FATAL:  password authentication failed for user "app"',
];

const connections = [
  'LOG:  connection received: host=10.0.0.10 port=54321',
  'LOG:  connection authorized: user=app database=production',
  'LOG:  disconnection: session time: 0:00:05.123 user=app database=production host=10.0.0.10',
];

const databases = ['production', 'production', 'production', 'analytics', 'staging'];
const users = ['app', 'app', 'app', 'readonly', 'admin'];
const hosts = ['10.0.0.10', '10.0.0.11', '10.0.0.12', '127.0.0.1'];

function pad(n) { return String(n).padStart(2, '0'); }

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatTimestamp(date) {
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())} ` +
         `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${String(date.getMilliseconds()).padStart(3,'0')} BRT`;
}

const lines = [];
const startDate = new Date('2026-04-24T00:00:00');
let currentTime = new Date(startDate);

// Gera ~2000 entradas ao longo do dia
for (let i = 0; i < 2000; i++) {
  // Avança o tempo entre 1ms e 30s
  currentTime = new Date(currentTime.getTime() + randomInt(100, 30000));

  const ts = formatTimestamp(currentTime);
  const pid = randomInt(10000, 99999);
  const db = randomItem(databases);
  const user = randomItem(users);
  const host = randomItem(hosts);
  const sessionLine = randomInt(1, 50);

  const prefix = `${ts} [${pid}]: [${sessionLine}-1] user=${user},db=${db},app=app,client=${host}`;

  const roll = Math.random();

  if (roll < 0.02) {
    // ~2% conexões
    lines.push(`${prefix} LOG:  connection received: host=${host} port=${randomInt(40000,65000)}`);
    lines.push(`${prefix} LOG:  connection authorized: user=${user} database=${db}`);

  } else if (roll < 0.06) {
    // ~4% erros
    const err = randomItem(errors);
    lines.push(`${prefix} ${err}`);

  } else if (roll < 0.10) {
    // ~4% slow queries (acima de 1000ms)
    const q = randomItem(queries);
    const dur = (randomInt(1000, 8000) + Math.random()).toFixed(3);
    lines.push(`${prefix} LOG:  duration: ${dur} ms  statement: ${q.sql}`);
    if (q.params) {
      lines.push(`${prefix} DETAIL:  ${q.params}`);
    }

  } else {
    // ~90% queries normais
    const q = randomItem(queries);
    const dur = (q.duration * (0.5 + Math.random())).toFixed(3);
    lines.push(`${prefix} LOG:  duration: ${dur} ms  statement: ${q.sql}`);
    if (q.params && Math.random() > 0.5) {
      lines.push(`${prefix} DETAIL:  ${q.params}`);
    }
  }

  // Checkpoint ocasional
  if (i % 200 === 0) {
    lines.push(`${ts} [${randomInt(1000,9999)}]: [1-1] user=,db=,app=,client= LOG:  checkpoint starting: time`);
    lines.push(`${ts} [${randomInt(1000,9999)}]: [2-1] user=,db=,app=,client= LOG:  checkpoint complete: wrote ${randomInt(100,5000)} buffers (${(Math.random()*10).toFixed(1)}%); distance=${randomInt(1000,50000)} kB`);
  }

  // Autovacuum ocasional
  if (i % 300 === 0) {
    const table = randomItem(['users', 'orders', 'products', 'sessions', 'audit_log']);
    lines.push(`${ts} [${randomInt(1000,9999)}]: [1-1] user=,db=${db},app=,client= LOG:  automatic vacuum of table "${db}.public.${table}": index scans: 1, pages: ${randomInt(10,500)} removed, ${randomInt(100,5000)} remain`);
  }
}

fs.writeFileSync(OUTPUT, lines.join('\n') + '\n');
console.log(`✅ Log gerado: ${OUTPUT}`);
console.log(`   Linhas: ${lines.length}`);
console.log(`   Tamanho: ${(fs.statSync(OUTPUT).size / 1024).toFixed(1)} KB`);
