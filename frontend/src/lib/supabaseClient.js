import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

const hasPlaceholderValue = (value) =>
  /your-project-ref|your-supabase|placeholder|replace-me/i.test(value);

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
