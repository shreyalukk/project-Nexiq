import { createClient } from '@supabase/supabase-js';

const hasPlaceholderValue = (value) =>
  /your-project-ref|your-supabase|placeholder|replace-me/i.test(value);

const fallbackSupabaseUrl = 'https://pqoaddfvsfqrvrkegdjz.supabase.co';
const fallbackSupabasePublishableKey =
  'sb_publishable_yYMI3_1GoVyp3EsouhtxRw_JupZ7EJg';

const envSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const envSupabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

const supabaseUrl =
  envSupabaseUrl && !hasPlaceholderValue(envSupabaseUrl)
    ? envSupabaseUrl
    : fallbackSupabaseUrl;
const supabasePublishableKey =
  envSupabasePublishableKey && !hasPlaceholderValue(envSupabasePublishableKey)
    ? envSupabasePublishableKey
    : fallbackSupabasePublishableKey;

const isValidSupabaseUrl = (() => {
  try {
    const url = new URL(supabaseUrl);
    return ['http:', 'https:'].includes(url.protocol) && !hasPlaceholderValue(supabaseUrl);
  } catch {
    return false;
  }
})();

export const isSupabaseConfigured =
  isValidSupabaseUrl &&
  Boolean(supabasePublishableKey) &&
  !hasPlaceholderValue(supabasePublishableKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
