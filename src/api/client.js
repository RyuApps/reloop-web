/**
 * 共通 HTTP クライアント
 */
import { getFirebaseAuth } from '../features/auth/firebaseAuth';

const baseURL = (process.env.VUE_APP_API_BASE_URL || '').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status, type) {
    super(message);
    this.status = status;
    this.type = type;
  }
}

export async function request(path, { method = 'GET', data, authenticated = false, expectedUid, timeout = 15000 } = {}) {
  const headers = { Accept: 'application/json' };
  if (authenticated) {
    const { auth } = await getFirebaseAuth();
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user || (expectedUid && user.uid !== expectedUid)) {
      throw new ApiError('ログインしてください。', 401, 'AUTHENTICATION_FAILED');
    }
    headers.Authorization = `Bearer ${await user.getIdToken()}`;
  }

  const multipart = data instanceof FormData;
  if (data !== undefined && !multipart) {
    headers['Content-Type'] = 'application/json';
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${baseURL}${path}`, {
      method,
      headers,
      body: multipart || data === undefined ? data : JSON.stringify(data),
      signal: controller.signal,
    });
    const contentType = response.headers.get('content-type') || '';
    const result = contentType.includes('application/json') ? await response.json() : null;
    if (!response.ok || !result || result.code !== 200) {
      throw new ApiError(
        (result && result.message) || 'API の応答を確認できませんでした。',
        response.ok && result ? result.code : response.status,
        result && result.type,
      );
    }
    return result.data;
  } finally {
    clearTimeout(timer);
  }
}
