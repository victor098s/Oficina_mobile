# Oficina JR Mobile (Expo / React Native)

Aplicativo mobile em **Expo + React Native** baseado no projeto desktop **Oficina JR**.

## Como funciona (igual ao projeto base)

- O app mobile se comunica com o **backend** (`backend/` copiado para este projeto), localmente ou hospedado no **Render**.
- O backend se comunica com o **PostgreSQL** local ou no **Neon**.
- A URL padrão da API é `https://projeto-p2qj.onrender.com` (Render). Ela pode ser sobrescrita por `EXPO_PUBLIC_API_URL` (ex.: backend local `http://127.0.0.1:3333` ou `http://10.0.2.2:3333` no emulador Android).

## Estrutura

- `frontend/` - aplicativo Expo, seus assets e dependências
- `backend/` - backend Express + PostgreSQL
- `sql_oficina_db.sql` - schema SQL de referência

## Pré-requisitos

- Node.js
- PostgreSQL rodando localmente

## 1) Configurar backend

Edite `backend/.env` (já copiado do projeto) com as credenciais do PostgreSQL:

- `DB_HOST=127.0.0.1`
- `DB_PORT=5432`
- `DB_USER=...`
- `DB_PASSWORD=...`
- `DB_NAME=...`

O backend aplica o schema automaticamente ao iniciar.

Para usar o **Neon**, informe a conexão no `backend/.env` (ou nas variáveis do Render):

- Opção 1: `DATABASE_URL=postgresql://usuario:senha@host.neon.tech/banco?sslmode=require`
- Opção 2: `DB_HOST`, `DB_PORT=5432`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e `DB_SSL=true`

## 2) Instalar dependências

No frontend:
```bash
cd frontend
npm install
```

No backend:
```bash
cd backend
npm install
```

## 3) Rodar

Terminal 1 (backend):
```bash
cd backend
npm start
```

Terminal 2 (app mobile):
```bash
cd frontend
npm start
```

Depois abra no emulador Android/iOS ou Expo Go.

## 4) Usar backend no Render + banco no Neon

**Backend (Render):**

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Variáveis de ambiente:
  - `DATABASE_URL` (connection string do Neon) **ou** `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` + `DB_SSL=true`
  - `API_AUTH_TOKEN` (obrigatório; a API recusa iniciar exposta sem token)
  - `GEMINI_API_KEY` (se usar as funções de IA)
- Configure `DATABASE_URL` em **Render > serviço do backend > Environment**; o `backend/.env` local não é enviado com o deploy.
- O backend detecta `PORT` automaticamente e escuta em `0.0.0.0`.
- Health check: `GET /api/health`

**App mobile (Expo/EAS):**

O app já aponta por padrão para `https://projeto-p2qj.onrender.com`. Crie `frontend/.env.local` (ou configure no painel do EAS Build):

```bash
EXPO_PUBLIC_API_URL=https://projeto-p2qj.onrender.com
EXPO_PUBLIC_API_TOKEN=mesmo-valor-de-API_AUTH_TOKEN
```

Depois rode `npx expo start --clear` (dev) ou gere um novo build com EAS. Variáveis `EXPO_PUBLIC_*` são embutidas no bundle, então alterações exigem novo build/reload.

## Observações

- O backend foi copiado do projeto desktop para manter a mesma comunicação com o PostgreSQL.
- Em celular físico usando backend local, use o IP da máquina na rede (ou um túnel); para emulador Android, o padrão `10.0.2.2` já funciona.
- No Render o disco é efêmero: fotos de veículos salvas em `backend/storage` podem ser perdidas em um novo deploy/reinício.
- Upload de foto e impressão/PDF permanecem como fluxos do desktop; no mobile o foco é gestão/consulta/cadastro via API.
