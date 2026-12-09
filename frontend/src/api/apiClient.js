const configuredApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = configuredApiBaseUrl;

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

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== null
        ? (typeof body === 'string' ? body : JSON.stringify(body))
        : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Unable to reach the NEXIQ server. Check your connection and try again.');
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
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
