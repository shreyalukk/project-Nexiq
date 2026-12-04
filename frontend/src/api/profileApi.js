const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function requestAuthJson(path, accessToken, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody?.message) {
        message = errorBody.message;
      }
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  return response.json();
}

export function fetchMyProfile(accessToken, signal) {
  return requestAuthJson('/api/me/profile', accessToken, {
    method: 'GET',
    signal,
  });
}

export function submitOnboarding(accessToken, payload) {
  return requestAuthJson('/api/me/onboarding', accessToken, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
