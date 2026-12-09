import { API_BASE_URL, apiRequest } from './apiClient';
import {
  isSupabaseConfigured as isSupabaseAuthConfigured,
  supabase,
} from '../lib/supabaseClient';

const canUseSupabaseFallback = isSupabaseAuthConfigured && Boolean(supabase);

export function fetchPlatformStats(signal) {
  if (!API_BASE_URL && canUseSupabaseFallback) {
    return fetchSupabasePlatformStats(signal);
  }
  return fetchWithSupabaseFallback(
    () => apiRequest('/api/public/stats', { signal }),
    () => fetchSupabasePlatformStats(signal)
  );
}

export function fetchPublicDomains(signal) {
  if (!API_BASE_URL && canUseSupabaseFallback) {
    return fetchSupabaseDomains(signal);
  }
  return fetchWithSupabaseFallback(
    () => apiRequest('/api/public/domains', { signal }),
    () => fetchSupabaseDomains(signal)
  );
}

async function fetchWithSupabaseFallback(backendRequest, supabaseRequest) {
  try {
    return await backendRequest();
  } catch (backendError) {
    if (!canUseSupabaseFallback) throw backendError;

    try {
      return await supabaseRequest();
    } catch (supabaseError) {
      if (supabaseError?.name === 'AbortError') throw supabaseError;
      const error = new Error(
        `${backendError.message} Direct Supabase fallback also failed: ${supabaseError.message}`
      );
      error.cause = supabaseError;
      throw error;
    }
  }
}

async function fetchSupabaseDomains(signal) {
  const { data, error } = await supabase
    .from('domains')
    .select('id,name,slug')
    .order('name', { ascending: true })
    .abortSignal(signal);

  if (error) throw new Error(error.message || 'Unable to load career domains.');
  return data || [];
}

async function fetchSupabasePlatformStats(signal) {
  const [internships, jobs, domains] = await Promise.all([
    countSupabaseRows('opportunities', 'is_active', true, 'opportunity_type', 'internship', signal),
    countSupabaseRows('opportunities', 'is_active', true, 'opportunity_type', 'job', signal),
    countSupabaseRows('domains', null, null, null, null, signal),
  ]);

  return {
    internships,
    jobs,
    opportunities: internships + jobs,
    domains,
    updatedAt: new Date().toISOString(),
  };
}

async function countSupabaseRows(table, firstColumn, firstValue, secondColumn, secondValue, signal) {
  let query = supabase
    .from(table)
    .select('id', { count: 'exact', head: true });

  if (firstColumn) query = query.eq(firstColumn, firstValue);
  if (secondColumn) query = query.eq(secondColumn, secondValue);

  const { count, error } = await query.abortSignal(signal);
  if (error) throw new Error(error.message || 'Unable to load live opportunity counts.');
  return count || 0;
}
