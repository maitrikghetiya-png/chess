import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isValidSupabaseKey, normalizeSupabaseUrl } from './supabaseUrl';

let cachedBrowserClient: SupabaseClient | null = null;

const SUPABASE_URL = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL) || '';
const SUPABASE_ANON_KEY = isValidSupabaseKey(import.meta.env.VITE_SUPABASE_ANON_KEY) || '';

export function isSupabaseBrowserConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/**
 * Browser-safe Supabase client initialized strictly with the public anon key.
 * Never imports or accesses SUPABASE_SERVICE_ROLE_KEY.
 * Auth persistence in localStorage is disabled so session tokens stay in memory only.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (cachedBrowserClient) {
    return cachedBrowserClient;
  }

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return null;
  }

  cachedBrowserClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedBrowserClient;
}
