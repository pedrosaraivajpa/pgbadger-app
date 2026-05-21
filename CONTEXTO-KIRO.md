# Contexto do Projeto — pgBadger Analyzer

> Cole este arquivo no início de uma nova conversa com o Kiro para retomar o projeto.

---

## O que foi construído

App web local para análise de logs PostgreSQL com pgBadger.
Roda em Linux, macOS e Windows sem instalar o pgBadger ou Docker.

**Repositório:** https://github.com/pedrosaraivajpa/scripts/tree/master/Postgres/pgbadger-analyzer

---

## Stack

- **Backend:** Node.js + Express + TypeScript (porta 3333)
- **Frontend:** React + Vite + TypeScript
- **pgBadger:** script Perl empacotado em `server/bin/pgbadger`
- **Perl:** usa o do sistema (Linux/Mac já tem; Windows precisa do Strawberry Perl)

---

## Estrutura

```
pgbadger-app/
├── client/src/
│   ├── App.tsx               # header, navegação, health check, botão atualizar pgBadger
│   ├── index.css             # tema escuro com CSS variables
│   ├── types.ts              # interfaces Report, ApiResponse
│   ├── services/api.ts       # axios: processLog, fetchReports, fetchReportStatus, deleteReport
│   ├── components/
│   │   ├── DropZone.tsx      # drag & drop de arquivo de log
│   │   └── StatusBadge.tsx   # badge processing/done/error
│   └── pages/
│       ├── Home.tsx          # upload + configurações (formato, prefix)
│       └── Reports.tsx       # histórico com polling a cada 3s
├── server/src/
│   ├── index.ts              # Express, static files, health check, endpoint de update
│   ├── types.ts              # interfaces Report, ProcessLogRequest, ApiResponse
│   ├── routes/logs.ts        # POST /process, GET /reports, GET /reports/:id/status, DELETE /reports/:id
│   └── services/pgbadger.ts  # findPerl(), checkPerl(), getPgBadgerVersion(), runPgBadger()
├── server/bin/pgbadger        # script Perl empacotado (1.6MB)
├── server/dist/               # TypeScript compilado
├── server/public/             # React compilado (servido em produção)
├── scripts/
│   └── update-pgbadger.js    # script Node para atualizar o pgBadger via terminal
├── sample-logs/
│   ├── generate-sample.js    # gera log de teste realista
│   └── postgresql-2026-04-24.log  # log de exemplo (2747 linhas, 485KB)
├── reports/                   # HTMLs gerados ficam aqui
├── logs/                      # logs temporários durante processamento
└── package.json               # scripts raiz
```

---

## Scripts disponíveis

```bash
npm run install:all      # instala dependências do server e client
npm run dev:server       # backend em modo dev (porta 3333)
npm run dev:client       # frontend em modo dev (porta 5173)
npm run build            # compila tudo para produção
npm start                # sobe servidor de produção (porta 3333)
npm run update:pgbadger  # atualiza o script pgBadger para versão mais recente
```

---

## Endpoints da API

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | /api/health | Status do Perl e versão do pgBadger |
| POST | /api/logs/process | Upload e processamento do log |
| GET | /api/logs/reports | Lista todos os relatórios |
| GET | /api/logs/reports/:id/status | Status de um relatório |
| DELETE | /api/logs/reports/:id | Remove um relatório |
| POST | /api/pgbadger/update | Atualiza o pgBadger para versão mais recente |

---

## Fluxo de processamento

```
Upload do .log → salva em logs/ → responde 202 → processa em background
→ perl server/bin/pgbadger → gera HTML em reports/ → atualiza reports.json
→ frontend faz polling a cada 3s → status vira "done" → botão Abrir aparece
```

---

## Decisões técnicas

- **Sem Docker:** pgBadger é um script Perl puro, empacotado direto no projeto
- **Sem banco de dados:** histórico salvo em `reports/reports.json`
- **Processamento assíncrono:** responde 202 imediatamente, processa em background
- **Polling:** frontend consulta status a cada 3s enquanto `status === 'processing'`
- **Atualização do pgBadger:** botão na UI faz POST /api/pgbadger/update que baixa do GitHub

---

## Próximas ideias (não implementadas)

- Suporte a logs `.gz` compactados direto
- Puxar logs via SSH de servidores remotos
- Comparar dois relatórios lado a lado
- Agendamento automático de análise
