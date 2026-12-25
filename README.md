# Oficina JR Mobile (Expo / React Native)

Aplicativo mobile em **Expo + React Native** baseado no projeto desktop **Oficina JR**.

## Como funciona (igual ao projeto base)

- O app mobile se comunica com o **backend local** (`backend/` copiado para este projeto).
- O backend se comunica com o **PostgreSQL** (mesma estrutura do projeto desktop).
- Não há configuração de URL da API na tela: o app usa localhost (`http://127.0.0.1:3333` / `http://10.0.2.2:3333` no emulador Android).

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

## Observações

- O backend foi copiado do projeto desktop para manter a mesma comunicação com o PostgreSQL.
- Como o app usa `localhost`, para testar em **celular físico** é necessário ajustar o endereço do backend no código (ou usar túnel/rede). Para emulador Android, já está configurado (`10.0.2.2`).
- Upload de foto e impressão/PDF permanecem como fluxos do desktop; no mobile o foco é gestão/consulta/cadastro via API.
