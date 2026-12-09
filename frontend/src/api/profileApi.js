import { API_BASE_URL, apiRequest } from './apiClient';
import {
  isSupabaseConfigured as isSupabaseAuthConfigured,
  supabase,
} from '../lib/supabaseClient';

const isSupabaseConfigured = !API_BASE_URL && isSupabaseAuthConfigured;

export function fetchMyProfile(accessToken, signal) {
  if (isSupabaseConfigured && supabase) {
    return fetchSupabaseProfile(accessToken, signal);
  }

  return apiRequest('/api/me/profile', {
    method: 'GET',
    token: accessToken,
    signal,
  });
}

export function submitOnboarding(accessToken, payload) {
  if (isSupabaseConfigured && supabase) {
    return saveSupabaseOnboarding(accessToken, payload);
  }

  return apiRequest('/api/me/onboarding', {
    method: 'PUT',
    token: accessToken,
    body: payload,
  });
}

async function fetchSupabaseProfile(accessToken, signal) {
  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError) throw authError;
  if (!authData.user) throw new Error('Your session has expired. Please sign in again.');

  let profileQuery = supabase
    .from('profiles')
    .select(
      'id,full_name,email,phone,location,bio,profile_photo_path,country,college,degree,branch,current_year_of_study,graduation_year,skills,preferred_work_mode,preferred_opportunity_type,onboarding_completed,is_admin,role'
    )
    .eq('id', authData.user.id)
    .maybeSingle();
  let domainsQuery = supabase
    .from('user_domains')
    .select('domain_id,domains(id,name,slug)')
    .eq('user_id', authData.user.id);

  if (signal) {
    profileQuery = profileQuery.abortSignal(signal);
    domainsQuery = domainsQuery.abortSignal(signal);
  }

  const [profileResult, domainsResult] = await Promise.all([profileQuery, domainsQuery]);
  if (profileResult.error) throw profileResult.error;
  if (domainsResult.error) throw domainsResult.error;

  const profile = profileResult.data || {};
  const domains = (domainsResult.data || [])
    .map((row) => row.domains)
    .filter(Boolean);
  const metadata = authData.user.user_metadata || {};
  const fullName = profile.full_name || metadata.full_name || '';
  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  const preferredWorkMode =
    profile.preferred_work_mode || metadata.preferred_work_mode || '';
  const preferredOpportunityType =
    profile.preferred_opportunity_type || metadata.preferred_opportunity_type || 'both';
  const hasRequiredFields =
    Boolean(fullName) &&
    Boolean(profile.college) &&
    Boolean(profile.degree) &&
    skills.length > 0 &&
    domains.length > 0 &&
    Boolean(preferredWorkMode) &&
    Boolean(profile.location);

  return {
    id: authData.user.id,
    email: profile.email || authData.user.email || '',
    fullName,
    phone: profile.phone || '',
    college: profile.college || '',
    degree: profile.degree || '',
    branch: profile.branch || '',
    currentYearOfStudy: profile.current_year_of_study ?? null,
    graduationYear: profile.graduation_year ?? null,
    skills,
    domains,
    preferredWorkMode,
    location: profile.location || '',
    country: profile.country || '',
    preferredOpportunityType,
    bio: profile.bio || '',
    profilePhotoPath: profile.profile_photo_path || '',
    onboardingCompleted:
      profile.onboarding_completed === true ||
      metadata.onboarding_completed === true ||
      hasRequiredFields,
    profileCompletion: calculateProfileCompletion({
      fullName,
      college: profile.college,
      degree: profile.degree,
      branch: profile.branch,
      graduationYear: profile.graduation_year,
      skills,
      domains,
      preferredWorkMode,
      location: profile.location,
      bio: profile.bio,
    }),
    isAdmin: profile.is_admin === true || profile.role === 'admin',
  };
}

async function saveSupabaseOnboarding(accessToken, payload) {
  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError) throw authError;
  if (!authData.user) throw new Error('Your session has expired. Please sign in again.');

  const user = authData.user;
  const skills = [...new Set((payload.skills || []).map((skill) => skill.trim()).filter(Boolean))];
  const domainIds = [...new Set(payload.domainIds || [])];
  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.email,
      full_name: payload.fullName.trim(),
      college: payload.college.trim(),
      degree: payload.degree.trim(),
      branch: payload.branch?.trim() || null,
      current_year_of_study: payload.currentYearOfStudy,
      graduation_year: payload.graduationYear,
      skills,
      preferred_work_mode: payload.preferredWorkMode,
      location: payload.location.trim(),
      country: payload.country?.trim() || null,
      preferred_opportunity_type: payload.preferredOpportunityType || 'both',
      bio: payload.bio?.trim() || null,
      onboarding_completed: true,
      updated_at: new Date().toISOString(),
      ...(payload.phone !== undefined ? { phone: payload.phone?.trim() || null } : {}),
      ...(payload.profilePhotoPath !== undefined
        ? { profile_photo_path: payload.profilePhotoPath?.trim() || null }
        : {}),
    },
    { onConflict: 'id' }
  );
  if (profileError) throw profileError;

  const { error: deleteDomainsError } = await supabase
    .from('user_domains')
    .delete()
    .eq('user_id', user.id);
  if (deleteDomainsError) throw deleteDomainsError;

  if (domainIds.length > 0) {
    const { error: insertDomainsError } = await supabase.from('user_domains').insert(
      domainIds.map((domainId) => ({ user_id: user.id, domain_id: domainId }))
    );
    if (insertDomainsError) throw insertDomainsError;
  }

  const { error: metadataError } = await supabase.auth.updateUser({
    data: {
      full_name: payload.fullName.trim(),
      preferred_work_mode: payload.preferredWorkMode,
      preferred_opportunity_type: payload.preferredOpportunityType || 'both',
      onboarding_completed: true,
    },
  });
  if (metadataError) throw metadataError;

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  return fetchSupabaseProfile(sessionData.session?.access_token || accessToken);
}

function calculateProfileCompletion({
  fullName,
  college,
  degree,
  branch,
  graduationYear,
  skills,
  domains,
  preferredWorkMode,
  location,
  bio,
}) {
  let score = 0;
  if (fullName.trim()) score += 15;
  if (college) score += 10;
  if (degree) score += 10;
  if (branch) score += 10;
  if (graduationYear != null) score += 5;
  if (skills.length > 0) score += 15;
  if (domains.length > 0) score += 15;
  if (preferredWorkMode) score += 10;
  if (location) score += 5;
  if (bio) score += 5;
  return Math.min(100, score);
}
