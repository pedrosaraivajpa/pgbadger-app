# 🐘 pgBadger Analyzer

Analise logs do PostgreSQL com pgBadger **sem instalar nada além do Perl**.
O script pgBadger já vem empacotado no projeto.

## Pré-requisitos

- [Node.js](https://nodejs.org/) 18+
- **Perl** (veja abaixo por OS)

### Perl por sistema operacional

| OS | Status | Como instalar |
|----|--------|---------------|
| Linux | ✅ Já vem instalado | `sudo apt install perl` se não tiver |
| macOS | ✅ Já vem instalado | `brew install perl` se quiser versão mais nova |
| Windows | ⚠️ Precisa instalar | [Strawberry Perl](https://strawberryperl.com/) |

## Instalação

```bash
cd pgbadger-app
npm run install:all
```

## Desenvolvimento

Abra dois terminais:

```bash
# Terminal 1 — backend (porta 3333)
npm run dev:server

# Terminal 2 — frontend (porta 5173)
npm run dev:client
```

Acesse: http://localhost:5173

## Produção (build único)

```bash
# Compila o React dentro de server/public
npm run build

# Inicia tudo na porta 3333
npm start
```

Acesse: http://localhost:3333

## Como usar

1. Acesse a interface no browser
2. Arraste ou selecione o arquivo `.log` do PostgreSQL
3. Escolha o formato do log (geralmente `stderr`)
4. Clique em **Processar Log**
5. O pgBadger processa o arquivo localmente via Perl
6. Abra o relatório gerado na aba **Relatórios**

## Formatos de log suportados

| Formato | `log_destination` no postgresql.conf |
|---------|--------------------------------------|
| `stderr` | `log_destination = 'stderr'` (padrão) |
| `csv` | `log_destination = 'csvlog'` |
| `syslog` | `log_destination = 'syslog'` |
| `jsonlog` | `log_destination = 'jsonlog'` (PG 15+) |

## Estrutura

```
pgbadger-app/
├── server/
│   ├── bin/pgbadger     # Script pgBadger empacotado (Perl)
│   └── src/
│       ├── index.ts
│       ├── routes/logs.ts
│       └── services/pgbadger.ts
├── client/              # React + Vite + TypeScript
├── logs/                # Logs temporários (criado automaticamente)
└── reports/             # Relatórios HTML gerados (criado automaticamente)
```
