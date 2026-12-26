// Backend padrão (Render). Para usar o backend local, defina EXPO_PUBLIC_API_URL
// em frontend/.env.local, ex.: http://127.0.0.1:3333 (ou http://10.0.2.2:3333 no emulador Android).
const DEFAULT_API_URL = 'https://projeto-p2qj.onrender.com';

const normalizeBaseUrl = (value) => String(value || '').trim().replace(/\/+$/, '');

// O Expo embute no bundle apenas variáveis EXPO_PUBLIC_* referenciadas com ponto.
// Configure em frontend/.env.local (dev) ou nas variáveis de ambiente do EAS Build.
const API_BASE_URL = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL) || DEFAULT_API_URL;
const API_TOKEN = String(process.env.EXPO_PUBLIC_API_TOKEN || '').trim();

export function getApiBaseUrl() {
  return API_BASE_URL;
}

function authHeaders() {
  return API_TOKEN ? { Authorization: `Bearer ${API_TOKEN}` } : {};
}

async function parseResponse(res) {
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok || !body?.ok) {
    const msg = body?.error || `Erro da API (${res.status}).`;
    throw new Error(msg);
  }
  return body;
}

export async function apiInvoke(action, payload = {}) {
  const base = getApiBaseUrl();

  let res;
  try {
    res = await fetch(`${base}/api/mobile/invoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({ action, payload }),
    });
  } catch {
    throw new Error(
      `Não foi possível conectar ao backend (${base}). Verifique a internet e se a API está ativa.`
    );
  }

  const body = await parseResponse(res);
  return body.data;
}

export async function testConnection() {
  const base = getApiBaseUrl();

  let res;
  try {
    res = await fetch(`${base}/api/health`, { headers: authHeaders() });
  } catch {
    throw new Error(
      `Não foi possível conectar ao backend (${base}). Verifique a internet e se a API está ativa.`
    );
  }

  const body = await parseResponse(res);
  return body;
}
