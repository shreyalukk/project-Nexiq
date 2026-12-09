import { API_BASE_URL, apiRequest } from './apiClient';
import {
  isSupabaseConfigured as isSupabaseAuthConfigured,
  supabase,
} from '../lib/supabaseClient';

const isSupabaseConfigured = !API_BASE_URL && isSupabaseAuthConfigured;

export function fetchPlatformStats(signal) {
  if (isSupabaseConfigured && supabase) {
    return fetchSupabasePlatformStats(signal);
  }
  return apiRequest('/api/public/stats', { signal });
}

export function fetchPublicDomains(signal) {
  if (isSupabaseConfigured && supabase) {
    return fetchSupabaseDomains(signal);
  }
  return apiRequest('/api/public/domains', { signal });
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
