# 🐘 pgBadger Analyzer

Analise logs do PostgreSQL direto no seu computador, sem instalar o pgBadger, sem Docker, sem configuração complexa.

---

## ✅ Pré-requisitos

| O que precisa | Onde baixar |
|---------------|-------------|
| Node.js 18+ | https://nodejs.org |
| Perl (Linux/Mac) | Já vem instalado no sistema |
| Perl (Windows) | https://strawberryperl.com |

---

## 🚀 Como usar

### 1. Baixe o projeto

```bash
git clone https://github.com/pedrosaraivajpa/pgbadger-app.git
cd pgbadger-app
```

### 2. Instale as dependências

```bash
npm run install:all
```

### 3. Inicie o app

```bash
npm start
```

### 4. Acesse no browser

```
http://localhost:3333
```

---

## 📋 Como analisar um log

1. Arraste o arquivo `.log` do PostgreSQL para a área de upload
2. Selecione o formato do log (geralmente **stderr**)
3. Clique em **Processar Log**
4. Aguarde o processamento
5. Clique em **Abrir** para ver o relatório no browser

---

## 📁 Formatos de log suportados

| Formato | Configuração no postgresql.conf |
|---------|----------------------------------|
| `stderr` | `log_destination = 'stderr'` ← padrão |
| `csv` | `log_destination = 'csvlog'` |
| `syslog` | `log_destination = 'syslog'` |
| `jsonlog` | `log_destination = 'jsonlog'` (PG 15+) |

---

## 🗂 Estrutura

```
pgbadger-analyzer/
├── server/
│   ├── bin/pgbadger     # pgBadger já empacotado (não precisa instalar)
│   ├── dist/            # servidor compilado
│   └── public/          # frontend compilado
├── client/              # código fonte React (para desenvolvimento)
├── sample-logs/         # log de exemplo para testar
└── reports/             # relatórios gerados ficam aqui
```

---

## ⚠️ Problemas comuns

**"Perl não encontrado" no Windows**
→ Instale o Strawberry Perl: https://strawberryperl.com e reinicie o terminal.

**Porta 3333 em uso**
→ Mude a porta: `PORT=3334 npm start`

**Log não processa**
→ Verifique se o formato selecionado bate com o `log_destination` do seu postgresql.conf.
