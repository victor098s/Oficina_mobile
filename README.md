# Oficina JR Mobile (Expo / React Native)

Aplicativo mobile em **Expo + React Native** baseado no projeto desktop **Oficina JR**.

## Como funciona

- O app mobile se comunica pela API HTTP iniciada pelo aplicativo desktop Electron.
- Essa API usa o mesmo arquivo SQLite do Electron; o app mobile não cria uma cópia do banco.
- No Electron e no navegador do computador, a API em `127.0.0.1:3333` é detectada automaticamente.
- A URL pode ser configurada em **Ajustes** sem gerar outro APK.
- No celular, informe em **Ajustes** o IP da máquina que executa o Electron, por exemplo `http://192.168.0.100:3333`.
- Não use `localhost` no celular: nesse contexto, ele aponta para o próprio aparelho.

## Estrutura

- `frontend/` - aplicativo Expo, seus assets e dependências
- `backend/` - código de integração; a API de dados e o SQLite são iniciados pelo projeto desktop
- `sql_oficina_db.sql` - schema SQL de referência do projeto

## Pré-requisitos

- Node.js
- Aplicativo desktop Electron Oficina JR iniciado no computador

## 1) Configurar backend

Inicie o aplicativo desktop Oficina JR. Ele inicia a API na porta `3333` e usa seu SQLite local. Para servir o celular, permita conexões na rede local do computador e mantenha os dois dispositivos no mesmo Wi-Fi.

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

No diretório do app mobile:
```bash
cd frontend
npm start
```

Depois abra no emulador Android/iOS ou Expo Go.

## 4) Configurar app mobile na rede Wi-Fi

No celular, abra **Ajustes**, informe `http://IP_DO_COMPUTADOR:3333` e toque em **Verificar conexão**. O IP é o IPv4 do computador que está executando o Electron; não use `localhost` no telefone. No Electron, o endereço e o token são obtidos automaticamente da integração do aplicativo desktop.

## Observações

- Em celular físico, use o IP da máquina na mesma rede Wi-Fi.
- Emulador Android: `http://10.0.2.2:3333` pode apontar para o computador hospedeiro.
- O aplicativo desktop deve estar aberto para a API SQLite ficar disponível.
- Quando o backend estiver desligado, o app informa a falha e não confirma dados como salvos.
