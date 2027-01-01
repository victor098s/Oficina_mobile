import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const API_URL_KEY = '@oficina/api_url';
const API_TOKEN_KEY = '@oficina/api_token';
const REQUEST_TIMEOUT_MS = 8000;
const GEMINI_REQUEST_TIMEOUT_MS = 120000;

const normalizeBaseUrl = (value) => String(value || '').trim().replace(/\/+$/, '');
const getElectronBridge = () => {
  const bridge = globalThis.window?.oficina;
  return bridge?.apiBaseUrl ? bridge : null;
};
const DEFAULT_API_URL = String(
  getElectronBridge()?.apiBaseUrl ||
    (Platform.OS === 'web' && globalThis.window?.location?.hostname
    ? `http://${globalThis.window.location.hostname}:3333`
      : process.env.EXPO_PUBLIC_API_URL || '')
).trim();
const DEFAULT_API_TOKEN = String(
  getElectronBridge()?.apiToken || process.env.EXPO_PUBLIC_API_TOKEN || ''
).trim();
let runtimeBaseUrl = normalizeBaseUrl(DEFAULT_API_URL);
let runtimeToken = DEFAULT_API_TOKEN;
let configLoadPromise = null;

export function isElectronApiAvailable() {
  return Boolean(getElectronBridge());
}

export function validateApiUrl(value) {
  const base = normalizeBaseUrl(value);
  if (!base) throw new Error('Informe a URL do servidor da oficina.');

  let url;
  try {
    url = new URL(base);
  } catch {
    throw new Error('Informe uma URL válida, por exemplo: http://192.168.0.100:3333.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('A URL deve começar com http:// ou https://.');
  }

  const hostname = url.hostname.toLowerCase();
  const isLoopback = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname);
  const localWebApp = Platform.OS === 'web' && isLoopback;
  if (isLoopback && !getElectronBridge() && !localWebApp) {
    throw new Error('Não use localhost: informe o IP da rede do computador.');
  }

  return base;
}

export function getApiBaseUrl() {
  return runtimeBaseUrl;
}

export function getApiToken() {
  return runtimeToken;
}

export async function loadApiConfiguration() {
  if (!configLoadPromise) {
    configLoadPromise = (async () => {
      const [savedUrl, savedToken] = await Promise.all([
        AsyncStorage.getItem(API_URL_KEY),
        AsyncStorage.getItem(API_TOKEN_KEY),
      ]);
      const bridge = getElectronBridge();
      runtimeBaseUrl = normalizeBaseUrl(
        bridge?.apiBaseUrl || savedUrl || DEFAULT_API_URL
      );
      runtimeToken = String(
        bridge?.apiBaseUrl ? bridge.apiToken || '' : savedToken ?? DEFAULT_API_TOKEN
      ).trim();
      return { baseUrl: runtimeBaseUrl, token: runtimeToken };
    })();
  }
  return configLoadPromise;
}

export async function saveApiConfiguration({ baseUrl, token }) {
  const validUrl = validateApiUrl(baseUrl);
  const validToken = String(token || '').trim();
  await Promise.all([
    AsyncStorage.setItem(API_URL_KEY, validUrl),
    AsyncStorage.setItem(API_TOKEN_KEY, validToken),
  ]);
  runtimeBaseUrl = validUrl;
  runtimeToken = validToken;
  return { baseUrl: validUrl, token: validToken };
}

function authHeaders() {
  return runtimeToken ? { Authorization: `Bearer ${runtimeToken}` } : {};
}

async function parseResponse(res) {
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (res.status === 401) {
    throw new Error('Não autorizado. Verifique o token de autenticação configurado.');
  }
  if (!res.ok || !body?.ok) {
    const msg = body?.error || `Erro da API (${res.status}).`;
    throw new Error(msg);
  }
  return body;
}

export async function apiInvoke(action, payload = {}) {
  const base = getApiBaseUrl();
  if (!base) throw new Error('Configure o endereço da API em Ajustes antes de continuar.');
  try {
    validateApiUrl(base);
  } catch (error) {
    throw error;
  }

  let res;
  const controller = new AbortController();
  const timeoutMs = action === 'gemini.parseText' || action === 'gemini.parseAudio'
    ? GEMINI_REQUEST_TIMEOUT_MS
    : REQUEST_TIMEOUT_MS;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    res = await fetch(`${base}/api/mobile/invoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({ action, payload }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      const isGeminiAction =
        action === 'gemini.parseText' || action === 'gemini.parseAudio';
      throw new Error(
        isGeminiAction
          ? `Tempo limite ao processar com o Gemini (${base}). Tente novamente.`
          : `Tempo limite ao conectar ao servidor (${base}).`
      );
    }
    throw new Error(
      `Não foi possível conectar ao servidor (${base}). Verifique o Wi-Fi e se o backend está ativo.`
    );
  } finally {
    clearTimeout(timeout);
  }

  const body = await parseResponse(res);
  return body.data;
}

export async function testConnection() {
  const base = getApiBaseUrl();
  if (!base) throw new Error('Configure o endereço da API em Ajustes.');
  validateApiUrl(base);

  let res;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    res = await fetch(`${base}/api/health`, {
      headers: authHeaders(),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(`Tempo limite ao conectar ao servidor (${base}).`);
    }
    throw new Error(
      `Não foi possível conectar ao servidor (${base}). Verifique o Wi-Fi e se o backend está ativo.`
    );
  } finally {
    clearTimeout(timeout);
  }

  const body = await parseResponse(res);
  return body;
}
