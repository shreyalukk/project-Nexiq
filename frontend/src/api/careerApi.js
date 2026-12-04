const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function apiRequest(path, { method = 'GET', token = null, body = null, signal } = {}) {
  const headers = {
    Accept: 'application/json',
  };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
    signal,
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

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export function fetchOpportunities(params = {}, signal) {
  const query = new URLSearchParams();
  if (params.type && params.type !== 'all') query.set('type', params.type);
  if (params.domainIds?.length) query.set('domainIds', params.domainIds.join(','));
  if (params.workMode && params.workMode !== 'all') query.set('workMode', params.workMode);
  if (params.compensation && params.compensation !== 'all') {
    query.set('compensation', params.compensation);
  }
  if (params.minSalary) query.set('minSalary', params.minSalary);
  if (params.location) query.set('location', params.location);
  if (params.experienceLevel && params.experienceLevel !== 'all') {
    query.set('experienceLevel', params.experienceLevel);
  }
  if (params.search) query.set('search', params.search);
  if (params.sort) query.set('sort', params.sort);
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.size !== undefined) query.set('size', String(params.size));

  const qs = query.toString();
  return apiRequest(`/api/public/opportunities${qs ? `?${qs}` : ''}`, { signal });
}

export function fetchOpportunityDetail(id, signal) {
  return apiRequest(`/api/public/opportunities/${encodeURIComponent(id)}`, { signal });
}

export function updateMyProfile(token, payload) {
  return apiRequest('/api/me/profile', { method: 'PUT', token, body: payload });
}

export function fetchSavedOpportunities(token, signal) {
  return apiRequest('/api/me/saved-opportunities', { token, signal });
}

export function saveOpportunity(token, opportunityId) {
  return apiRequest(`/api/me/saved-opportunities/${encodeURIComponent(opportunityId)}`, {
    method: 'POST',
    token,
  });
}

export function unsaveOpportunity(token, opportunityId) {
  return apiRequest(`/api/me/saved-opportunities/${encodeURIComponent(opportunityId)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchApplications(token, signal) {
  return apiRequest('/api/me/applications', { token, signal });
}

export function upsertApplication(token, opportunityId, payload) {
  return apiRequest(`/api/me/applications/${encodeURIComponent(opportunityId)}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export function deleteApplication(token, opportunityId) {
  return apiRequest(`/api/me/applications/${encodeURIComponent(opportunityId)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchResumes(token, signal) {
  return apiRequest('/api/me/resumes', { token, signal });
}

export function createResume(token, payload) {
  return apiRequest('/api/me/resumes', { method: 'POST', token, body: payload });
}

export function updateResume(token, id, payload) {
  return apiRequest(`/api/me/resumes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export function deleteResume(token, id) {
  return apiRequest(`/api/me/resumes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchSkillRoles(token, signal) {
  return apiRequest('/api/me/skill-assessments/roles', { token, signal });
}

export function fetchSkillAssessments(token, signal) {
  return apiRequest('/api/me/skill-assessments', { token, signal });
}

export function evaluateSkillAssessment(token, payload) {
  return apiRequest('/api/me/skill-assessments/evaluate', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function fetchAiUsage(token, signal) {
  return apiRequest('/api/me/ai/usage', { token, signal });
}

export function sendAiChat(token, payload) {
  return apiRequest('/api/me/ai/chat', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function fetchAdminOpportunities(token, signal) {
  return apiRequest('/api/admin/opportunities', { token, signal });
}

export function createAdminOpportunity(token, payload) {
  return apiRequest('/api/admin/opportunities', { method: 'POST', token, body: payload });
}

export function updateAdminOpportunity(token, id, payload) {
  return apiRequest(`/api/admin/opportunities/${encodeURIComponent(id)}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export function deleteAdminOpportunity(token, id) {
  return apiRequest(`/api/admin/opportunities/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}
