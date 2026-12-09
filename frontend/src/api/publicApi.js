import {
  isSupabaseConfigured as isSupabaseAuthConfigured,
  supabase,
} from '../lib/supabaseClient';

const canUseSupabaseFallback = isSupabaseAuthConfigured && Boolean(supabase);

export function fetchPlatformStats(signal) {
  if (!canUseSupabaseFallback) {
    throw new Error('Supabase is not configured.');
  }
  return fetchSupabasePlatformStats(signal);
}

export function fetchPublicDomains(signal) {
  if (!canUseSupabaseFallback) {
    throw new Error('Supabase is not configured.');
  }
  return fetchSupabaseDomains(signal);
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
