import { apiRequest } from './apiClient';

export function fetchMyProfile(accessToken, signal) {
  return apiRequest('/api/me/profile', {
    method: 'GET',
    token: accessToken,
    signal,
  });
}

export function submitOnboarding(accessToken, payload) {
  return apiRequest('/api/me/onboarding', {
    method: 'PUT',
    token: accessToken,
    body: payload,
  });
}
