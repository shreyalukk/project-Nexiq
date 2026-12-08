import { apiRequest } from './apiClient';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export function fetchOpportunities(params = {}, signal) {
  if (isSupabaseConfigured && supabase) {
    return fetchSupabaseOpportunities(params, signal);
  }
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
  if (isSupabaseConfigured && supabase) {
    return fetchSupabaseOpportunityDetail(id, signal);
  }
  return apiRequest(`/api/public/opportunities/${encodeURIComponent(id)}`, { signal });
}

function mapSupabaseOpportunity(row) {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    companyDescription: row.company_description,
    description: row.description,
    responsibilities: row.responsibilities || [],
    domainId: row.domain_id,
    domain: row.domains || null,
    opportunityType: row.opportunity_type,
    workMode: row.work_mode,
    compensationType: row.compensation_type,
    location: row.location,
    city: row.city,
    country: row.country,
    isRemote: row.is_remote,
    skills: row.skills || [],
    experienceLevel: row.experience_level,
    eligibility: row.eligibility,
    qualifications: row.qualifications,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    salaryCurrency: row.salary_currency,
    salaryPeriod: row.salary_period,
    internshipDuration: row.internship_duration,
    contactDetails: row.contact_details,
    applicationUrl: row.application_url,
    sourceName: row.source_name,
    deadline: row.deadline,
    isActive: row.is_active,
    publishedAt: row.published_at,
  };
}

async function fetchSupabaseOpportunities(params = {}, signal) {
  const size = Number(params.size) || 9;
  const page = Number(params.page) || 0;
  const from = page * size;
  const to = from + size - 1;

  let query = supabase
    .from('opportunities')
    .select('*,domains(id,name,slug)', { count: 'exact' })
    .eq('is_active', true);

  if (params.type && params.type !== 'all') {
    query = query.eq('opportunity_type', params.type);
  }
  if (params.domainIds?.length) {
    query = query.in('domain_id', params.domainIds);
  }
  if (params.workMode && params.workMode !== 'all') {
    query = query.eq('work_mode', params.workMode);
  }
  if (params.compensation && params.compensation !== 'all') {
    query = query.eq('compensation_type', params.compensation);
  }
  if (params.minSalary) {
    query = query.gte('salary_min', Number(params.minSalary));
  }
  if (params.location) {
    query = query.or(`location.ilike.%${params.location}%,city.ilike.%${params.location}%,country.ilike.%${params.location}%`);
  }
  if (params.experienceLevel && params.experienceLevel !== 'all') {
    query = query.eq('experience_level', params.experienceLevel);
  }
  if (params.search) {
    query = query.or(`title.ilike.%${params.search}%,company.ilike.%${params.search}%,description.ilike.%${params.search}%`);
  }

  if (params.sort === 'deadline') {
    query = query.order('deadline', { ascending: true });
  } else if (params.sort === 'salary_desc') {
    query = query.order('salary_max', { ascending: false, nullsFirst: false });
  } else if (params.sort === 'title_asc') {
    query = query.order('title', { ascending: true });
  } else {
    query = query.order('published_at', { ascending: false });
  }

  const { data, count, error } = await query.range(from, to).abortSignal(signal);
  if (error) throw new Error(error.message || 'Unable to load opportunities.');

  const totalItems = count || 0;
  return {
    items: (data || []).map(mapSupabaseOpportunity),
    page,
    size,
    totalItems,
    totalPages: totalItems === 0 ? 0 : Math.ceil(totalItems / size),
  };
}

async function fetchSupabaseOpportunityDetail(id, signal) {
  const { data, error } = await supabase
    .from('opportunities')
    .select('*,domains(id,name,slug)')
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle()
    .abortSignal(signal);

  if (error) throw new Error(error.message || 'Unable to load opportunity details.');
  if (!data) throw new Error('Opportunity not found.');
  return mapSupabaseOpportunity(data);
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
