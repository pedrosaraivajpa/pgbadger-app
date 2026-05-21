# 📊 06 — Análise de Logs com pgBadger

Scripts e ferramentas para análise de logs do PostgreSQL com pgBadger.

---

## Conteúdo

| Item | O que faz |
|------|-----------|
| `pgbadger-analyzer/` | App web local para análise de logs sem instalar o pgBadger |
| `02_install_pgbadger_servidor.sql` | Procedimento de instalação/atualização do pgBadger no servidor (via httpd) |
| `03_install_pgbadger_v2.sql` | Versão alternativa do procedimento de instalação do pgBadger |

---

## 🚀 pgBadger Analyzer (app web local)

Analise logs do PostgreSQL direto no browser, sem instalar o pgBadger, sem Docker.

### Pré-requisitos
- Node.js 18+
- Perl (Linux/Mac: já vem instalado | Windows: [Strawberry Perl](https://strawberryperl.com/))

### Como usar

```bash
cd pgbadger-analyzer
npm run install:all
npm start
# acesse http://localhost:3333
```

### Funcionalidades
- Upload de log via drag & drop
- Suporte a formatos: `stderr`, `csv`, `syslog`, `jsonlog`
- Processamento assíncrono com polling de status
- Histórico de relatórios gerados
- Botão de atualização do pgBadger embutido

---

## Instalação do pgBadger no servidor (modo tradicional)

Use `02_install_pgbadger_servidor.sql` ou `03_install_pgbadger_v2.sql` para instalar o pgBadger diretamente no servidor Linux com httpd, gerando relatórios via cron.

### Pré-requisitos
```bash
yum install httpd perl-devel wget
systemctl start httpd
systemctl enable httpd
firewall-cmd --permanent --add-port=80/tcp
firewall-cmd --reload
```

### Exemplo de cron para geração automática
```bash
# Gera relatório a cada hora
0 * * * * /root/pgbadger_refresh.sh
```

---

## Formatos de log suportados

| Formato | `log_destination` no postgresql.conf |
|---------|--------------------------------------|
| `stderr` | `log_destination = 'stderr'` ← padrão |
| `csv` | `log_destination = 'csvlog'` |
| `syslog` | `log_destination = 'syslog'` |
| `jsonlog` | `log_destination = 'jsonlog'` (PG 15+) |
