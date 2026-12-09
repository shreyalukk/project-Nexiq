import { apiRequest } from './apiClient';
import {
  isSupabaseConfigured as isSupabaseAuthConfigured,
  supabase,
} from '../lib/supabaseClient';
import { submitOnboarding } from './profileApi';
import {
  calculateSkillAssessment,
  SKILL_ASSESSMENT_FORMULA,
  SKILL_ROLE_DEFINITIONS,
} from './skillAssessmentLogic';

const isSupabaseConfigured = isSupabaseAuthConfigured && Boolean(supabase);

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
  return submitOnboarding(token, payload);
}

export async function fetchSavedOpportunities(token, signal) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    let query = supabase
      .from('saved_opportunities')
      .select('id,opportunity_id,created_at,opportunities(*,domains(id,name,slug))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (signal) query = query.abortSignal(signal);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapSavedOpportunityRow);
  }

  return apiRequest('/api/me/saved-opportunities', { token, signal });
}

export async function saveOpportunity(token, opportunityId) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const { data, error } = await supabase
      .from('saved_opportunities')
      .upsert(
        { user_id: user.id, opportunity_id: opportunityId },
        { onConflict: 'user_id,opportunity_id' }
      )
      .select('id,opportunity_id,created_at,opportunities(*,domains(id,name,slug))')
      .single();
    if (error) throw error;
    return mapSavedOpportunityRow(data);
  }

  return apiRequest(`/api/me/saved-opportunities/${encodeURIComponent(opportunityId)}`, {
    method: 'POST',
    token,
  });
}

export async function unsaveOpportunity(token, opportunityId) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const { error } = await supabase
      .from('saved_opportunities')
      .delete()
      .eq('user_id', user.id)
      .eq('opportunity_id', opportunityId);
    if (error) throw error;
    return;
  }

  return apiRequest(`/api/me/saved-opportunities/${encodeURIComponent(opportunityId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function fetchApplications(token, signal) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    let query = supabase
      .from('applications')
      .select(
        'id,opportunity_id,status,applied_at,notes,created_at,updated_at,opportunities(*,domains(id,name,slug))'
      )
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (signal) query = query.abortSignal(signal);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapApplicationRow);
  }

  return apiRequest('/api/me/applications', { token, signal });
}

export async function upsertApplication(token, opportunityId, payload) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const status = payload.status.trim().toLowerCase();
    const { data: existing, error: existingError } = await supabase
      .from('applications')
      .select('applied_at,notes')
      .eq('user_id', user.id)
      .eq('opportunity_id', opportunityId)
      .maybeSingle();
    if (existingError) throw existingError;

    const now = new Date().toISOString();
    const appliedAt = ['applied', 'assessment', 'interview', 'offer'].includes(status)
      ? now
      : existing?.applied_at || null;
    const notes =
      payload.notes === undefined
        ? existing?.notes || null
        : payload.notes?.trim() || null;
    const { data, error } = await supabase
      .from('applications')
      .upsert(
        {
          user_id: user.id,
          opportunity_id: opportunityId,
          status,
          applied_at: appliedAt,
          notes,
          updated_at: now,
        },
        { onConflict: 'user_id,opportunity_id' }
      )
      .select(
        'id,opportunity_id,status,applied_at,notes,created_at,updated_at,opportunities(*,domains(id,name,slug))'
      )
      .single();
    if (error) throw error;
    return mapApplicationRow(data);
  }

  return apiRequest(`/api/me/applications/${encodeURIComponent(opportunityId)}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export async function deleteApplication(token, opportunityId) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const { error } = await supabase
      .from('applications')
      .delete()
      .eq('user_id', user.id)
      .eq('opportunity_id', opportunityId);
    if (error) throw error;
    return;
  }

  return apiRequest(`/api/me/applications/${encodeURIComponent(opportunityId)}`, {
    method: 'DELETE',
    token,
  });
}

export async function fetchResumes(token, signal) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    let query = supabase
      .from('resumes')
      .select('id,resume_title,template_name,resume_data,created_at,updated_at')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (signal) query = query.abortSignal(signal);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapResumeRow);
  }

  return apiRequest('/api/me/resumes', { token, signal });
}

export async function createResume(token, payload) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('resumes')
      .insert({
        user_id: user.id,
        resume_title: payload.resumeTitle.trim(),
        template_name: payload.templateName.trim().toLowerCase(),
        resume_data: payload.resumeData,
        updated_at: now,
      })
      .select('id,resume_title,template_name,resume_data,created_at,updated_at')
      .single();
    if (error) throw error;
    return mapResumeRow(data);
  }

  return apiRequest('/api/me/resumes', { method: 'POST', token, body: payload });
}

export async function updateResume(token, id, payload) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const { data, error } = await supabase
      .from('resumes')
      .update({
        resume_title: payload.resumeTitle.trim(),
        template_name: payload.templateName.trim().toLowerCase(),
        resume_data: payload.resumeData,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', user.id)
      .select('id,resume_title,template_name,resume_data,created_at,updated_at')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Resume not found.');
    return mapResumeRow(data);
  }

  return apiRequest(`/api/me/resumes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export async function deleteResume(token, id) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const { error } = await supabase
      .from('resumes')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    return;
  }

  return apiRequest(`/api/me/resumes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export function fetchSkillRoles(token, signal) {
  if (isSupabaseConfigured && supabase) {
    return Promise.resolve(SKILL_ROLE_DEFINITIONS);
  }
  return apiRequest('/api/me/skill-assessments/roles', { token, signal });
}

export async function fetchSkillAssessments(token, signal) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    let query = supabase
      .from('skill_assessments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (signal) query = query.abortSignal(signal);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(mapSkillAssessmentRow);
  }

  return apiRequest('/api/me/skill-assessments', { token, signal });
}

export async function evaluateSkillAssessment(token, payload) {
  if (isSupabaseConfigured && supabase) {
    const user = await getSupabaseUser(token);
    const result = calculateSkillAssessment(payload.targetRole, payload.skillRatings);
    const { data, error } = await supabase
      .from('skill_assessments')
      .insert({
        user_id: user.id,
        target_role: result.targetRole,
        skill_ratings: result.skillRatings,
        readiness_score: result.readinessScore,
        matched_skills: result.matchedSkills,
        missing_skills: result.missingSkills,
        recommended_skills: result.recommendedSkills,
        project_suggestions: result.projectSuggestions,
        updated_at: result.createdAt,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapSkillAssessmentRow(data);
  }

  return apiRequest('/api/me/skill-assessments/evaluate', {
    method: 'POST',
    token,
    body: payload,
  });
}

export function fetchAiUsage(token, signal) {
  return fetchSupabaseAiUsage(token, signal);
}

export async function sendAiChat(token, payload) {
  const user = await getSupabaseUser(token);
  const today = new Date().toISOString().slice(0, 10);
  const { data: usageRow, error: usageError } = await supabase
    .from('ai_usage_logs')
    .select('request_count')
    .eq('user_id', user.id)
    .eq('usage_date', today)
    .maybeSingle();
  if (usageError) throw usageError;

  const dailyLimit = 15;
  const usedToday = usageRow?.request_count || 0;
  if (usedToday >= dailyLimit) {
    throw new Error('You have reached the daily AI request limit.');
  }

  const nextCount = usedToday + 1;
  const { error: updateError } = await supabase
    .from('ai_usage_logs')
    .upsert(
      {
        user_id: user.id,
        usage_date: today,
        request_count: nextCount,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,usage_date' }
    );
  if (updateError) throw updateError;

  return {
    reply: createStructuredCareerReply(payload),
    providerMode: 'nexiq-structured-advisor',
    dailyLimit,
    usedToday: nextCount,
    remainingToday: dailyLimit - nextCount,
  };
}

async function getSupabaseUser(token) {
  const { data, error } = await supabase.auth.getUser(token);
  if (error) throw error;
  if (!data.user) throw new Error('Your session has expired. Please sign in again.');
  return data.user;
}

async function fetchSupabaseAiUsage(token, signal) {
  const user = await getSupabaseUser(token);
  const today = new Date().toISOString().slice(0, 10);
  let query = supabase
    .from('ai_usage_logs')
    .select('request_count')
    .eq('user_id', user.id)
    .eq('usage_date', today)
    .maybeSingle();
  if (signal) query = query.abortSignal(signal);

  const { data, error } = await query;
  if (error) throw error;
  const dailyLimit = 15;
  const usedToday = data?.request_count || 0;
  return {
    dailyLimit,
    usedToday,
    remainingToday: Math.max(0, dailyLimit - usedToday),
    providerMode: 'nexiq-structured-advisor',
  };
}

function createStructuredCareerReply(payload) {
  const message = payload.message?.trim() || 'career guidance';
  const context = payload.contextText?.trim();
  const topic = payload.topic || 'resume';
  const topicGuidance = {
    resume: 'Start with a one-line impact summary, then use 3-5 bullets with action, tool, and measurable result.',
    interview: 'Prepare a 60-second introduction, 4 STAR stories, and 10 role-specific questions.',
    skills: 'Prioritize one core technical skill, one supporting tool, and one communication skill each week.',
    roadmap: 'Use a 6-week plan: fundamentals, one portfolio project, interview practice, applications, and review.',
    jd: 'Extract responsibilities, required skills, preferred skills, and keywords, then map them to evidence.',
    projects: 'Choose two projects with a clear user problem, measurable outcome, and a concise technical explanation.',
  };

  const sections = [
    `NEXIQ structured guidance for: ${message}`,
    topicGuidance[topic] || topicGuidance.resume,
  ];
  if (context) {
    sections.push(`Context reviewed:\n${context.slice(0, 1200)}`);
  }
  sections.push(
    'Next steps:\n1. Identify the strongest evidence you already have.\n2. Convert each point into a clear outcome.\n3. Practice a concise explanation before applying.'
  );
  return sections.join('\n\n');
}

async function fetchSupabaseAdminOpportunities(token, signal) {
  await getSupabaseUser(token);
  let query = supabase
    .from('opportunities')
    .select('*,domains(id,name,slug)')
    .order('created_at', { ascending: false });
  if (signal) query = query.abortSignal(signal);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(mapSupabaseOpportunity);
}

function mapOpportunityPayload(payload) {
  return {
    title: payload.title?.trim(),
    company: payload.company?.trim(),
    company_description: payload.companyDescription?.trim() || null,
    description: payload.description?.trim() || null,
    responsibilities: payload.responsibilities || [],
    domain_id: payload.domainId,
    opportunity_type: payload.opportunityType,
    work_mode: payload.workMode || null,
    compensation_type: payload.compensationType || null,
    location: payload.location?.trim() || null,
    city: payload.city?.trim() || null,
    country: payload.country?.trim() || null,
    is_remote: payload.isRemote ?? null,
    skills: payload.skills || [],
    experience_level: payload.experienceLevel || null,
    eligibility: payload.eligibility?.trim() || null,
    qualifications: payload.qualifications?.trim() || null,
    salary_min: payload.salaryMin ?? null,
    salary_max: payload.salaryMax ?? null,
    salary_currency: payload.salaryCurrency || null,
    salary_period: payload.salaryPeriod || null,
    internship_duration: payload.internshipDuration || null,
    contact_details: payload.contactDetails?.trim() || null,
    application_url: payload.applicationUrl?.trim() || null,
    source_name: payload.sourceName || null,
    deadline: payload.deadline || null,
    is_active: payload.isActive !== false,
    published_at: payload.publishedAt || new Date().toISOString(),
  };
}

function mapSavedOpportunityRow(row) {
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    savedAt: row.created_at,
    opportunity: row.opportunities ? mapSupabaseOpportunity(row.opportunities) : null,
  };
}

function mapApplicationRow(row) {
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    status: row.status,
    appliedAt: row.applied_at,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    opportunity: row.opportunities ? mapSupabaseOpportunity(row.opportunities) : null,
  };
}

function mapResumeRow(row) {
  return {
    id: row.id,
    resumeTitle: row.resume_title,
    templateName: row.template_name,
    resumeData: row.resume_data || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSkillAssessmentRow(row) {
  return {
    id: row.id,
    targetRole: row.target_role,
    skillRatings: row.skill_ratings || {},
    readinessScore: row.readiness_score || 0,
    matchedSkills: row.matched_skills || [],
    missingSkills: row.missing_skills || [],
    recommendedSkills: row.recommended_skills || [],
    projectSuggestions: row.project_suggestions || [],
    formulaExplanation: SKILL_ASSESSMENT_FORMULA,
    createdAt: row.created_at,
  };
}

export function fetchAdminOpportunities(token, signal) {
  return fetchSupabaseAdminOpportunities(token, signal);
}

export async function createAdminOpportunity(token, payload) {
  await getSupabaseUser(token);
  const { data, error } = await supabase
    .from('opportunities')
    .insert(mapOpportunityPayload(payload))
    .select('*,domains(id,name,slug)')
    .single();
  if (error) throw error;
  return mapSupabaseOpportunity(data);
}

export async function updateAdminOpportunity(token, id, payload) {
  await getSupabaseUser(token);
  const { data, error } = await supabase
    .from('opportunities')
    .update(mapOpportunityPayload(payload))
    .eq('id', id)
    .select('*,domains(id,name,slug)')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Opportunity not found.');
  return mapSupabaseOpportunity(data);
}

export async function deleteAdminOpportunity(token, id) {
  await getSupabaseUser(token);
  const { error } = await supabase
    .from('opportunities')
    .delete()
    .eq('id', id);
  if (error) throw error;
}
