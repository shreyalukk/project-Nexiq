const DEFAULT_PRODUCTION_API_BASE_URL = 'https://nexiq-backend.onrender.com';
const configuredApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL =
  configuredApiBaseUrl || (import.meta.env.PROD ? DEFAULT_PRODUCTION_API_BASE_URL : '');

const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [1500, 3000, 6000, 12000];

export async function apiRequest(path, {
  method = 'GET',
  token = null,
  body = null,
  signal,
  headers: customHeaders,
} = {}) {
  if (import.meta.env.PROD && !API_BASE_URL) {
    throw new Error('This feature is unavailable because the NEXIQ API has not been deployed.');
  }

  const headers = {
    Accept: 'application/json',
    ...(customHeaders || {}),
  };

  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const requestOptions = {
    method,
    headers,
    body: body !== null
      ? (typeof body === 'string' ? body : JSON.stringify(body))
      : undefined,
    signal,
  };
  const maxAttempts = method === 'GET' ? RETRY_DELAYS_MS.length + 1 : 1;
  let response;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      response = await fetch(`${API_BASE_URL}${path}`, requestOptions);
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      if (attempt === maxAttempts - 1) {
        throw new Error(
          'Unable to reach the NEXIQ server. Check your connection or CORS settings; a sleeping Render instance may also need a moment to wake up.'
        );
      }
      await waitForRetry(signal, RETRY_DELAYS_MS[attempt]);
      continue;
    }

    if (attempt < maxAttempts - 1 && RETRYABLE_STATUSES.has(response.status)) {
      await waitForRetry(signal, RETRY_DELAYS_MS[attempt]);
      continue;
    }
    break;
  }

  if (!response.ok) {
    let message = RETRYABLE_STATUSES.has(response.status)
      ? 'The NEXIQ server is waking up after inactivity or is temporarily unavailable. Please try again in a moment.'
      : `Request failed with status ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody?.message) message = errorBody.message;
    } catch {
      if (response.status >= 500) {
        message = 'The NEXIQ server is temporarily unavailable.';
      }
    }
    throw new Error(message);
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('The NEXIQ API is unavailable. Please refresh and try again.');
  }
  return response.json();
}

function waitForRetry(signal, delayMs) {
  return new Promise((resolve, reject) => {
    let timeoutId;
    const cleanup = () => signal?.removeEventListener('abort', abort);
    const abort = () => {
      clearTimeout(timeoutId);
      cleanup();
      const error = new Error('The operation was aborted.');
      error.name = 'AbortError';
      reject(error);
    };

    if (signal?.aborted) {
      abort();
      return;
    }

    timeoutId = setTimeout(() => {
      cleanup();
      resolve();
    }, delayMs);
    signal?.addEventListener('abort', abort, { once: true });
  });
}
