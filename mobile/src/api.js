import Constants from 'expo-constants';

// Resolves the dev machine's LAN IP from the Expo dev server host, so the app
// can reach the local API from a physical device or the Android emulator, not
// just the iOS simulator. Falls back to localhost (e.g. web).
function resolveApiBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0];
  return host ? `http://${host}:4000` : 'http://localhost:4000';
}

export const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function apiFetch(path, { method = 'GET', body, accessToken } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('network_error', 'Nu am putut contacta serverul. Verifică conexiunea și încearcă din nou.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.code || 'unknown_error', data.message || 'A apărut o eroare neașteptată.');
  }
  return data;
}

export function getHealth() {
  return apiFetch('/v1/health');
}

export function requestOtp(phone) {
  return apiFetch('/v1/auth/otp/request', { method: 'POST', body: { phone } });
}

export function verifyOtp(phone, code) {
  return apiFetch('/v1/auth/otp/verify', { method: 'POST', body: { phone, code } });
}

export function submitAgeGate(accessToken, birthDate) {
  return apiFetch('/v1/auth/age-gate', {
    method: 'POST',
    body: { birth_date: birthDate },
    accessToken,
  });
}

export function registerPushToken(accessToken, token, platform) {
  return apiFetch('/v1/push/register', {
    method: 'POST',
    body: { token, platform },
    accessToken,
  });
}

export async function getMe(accessToken) {
  console.log('[DIAG] getMe calling', `${API_BASE_URL}/v1/me`);
  const res = await fetch(`${API_BASE_URL}/v1/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  console.log('[DIAG] getMe status', res.status);
  if (res.status === 401) { const e = new Error('unauthorized'); e.unauthorized = true; throw e; }
  if (!res.ok) throw new Error('me_failed');
  return res.json();
}

export async function refreshSession(refreshToken) {
  console.log('[DIAG] refreshSession calling', `${API_BASE_URL}/v1/auth/refresh`);
  const res = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  console.log('[DIAG] refreshSession status', res.status);
  if (!res.ok) throw new Error('refresh_failed');
  return res.json(); // { access_token }
}
