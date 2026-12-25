import { Platform } from 'react-native';

const DEFAULT_BASE = Platform.OS === 'android' ? 'http://10.0.2.2:3333' : 'http://127.0.0.1:3333';

export function getApiBaseUrl() {
  return DEFAULT_BASE;
}

export async function apiInvoke(action, payload = {}) {
  const base = getApiBaseUrl();

  let res;
  try {
    res = await fetch(`${base}/api/mobile/invoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    });
  } catch {
    throw new Error('Não foi possível conectar ao backend local. Verifique se o servidor está rodando em http://127.0.0.1:3333.');
  }

  let body = null;
  try { body = await res.json(); } catch { body = null; }

  if (!res.ok || !body?.ok) {
    const msg = body?.error || `Erro da API (${res.status}).`;
    throw new Error(msg);
  }
  return body.data;
}

export async function testConnection() {
  const base = getApiBaseUrl();
  let res;
  try {
    res = await fetch(`${base}/api/health`);
  } catch {
    throw new Error('Não foi possível conectar ao backend local. Verifique se o servidor está rodando em http://127.0.0.1:3333.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body?.ok) throw new Error(body?.error || `Falha na conexão (${res.status}).`);
  return body;
}
