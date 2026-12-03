import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isValidSupabaseKey, normalizeSupabaseUrl } from '../lib/supabaseUrl.ts';

let cachedAdminClient: SupabaseClient | null = null;

function resolveServerSupabaseUrl(): string | null {
  return (
    normalizeSupabaseUrl(process.env.SUPABASE_URL) ||
    normalizeSupabaseUrl(process.env.VITE_SUPABASE_URL)
  );
}

function resolveServiceRoleKey(): string | null {
  return isValidSupabaseKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isSupabaseServerConfigured(): boolean {
  return Boolean(resolveServerSupabaseUrl() && resolveServiceRoleKey());
}

/**
 * Returns a strictly server-side Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Never import this module from browser-bundled React components.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  const url = resolveServerSupabaseUrl();
  const serviceRoleKey = resolveServiceRoleKey();
  if (!url || !serviceRoleKey) {
    return null;
  }

  cachedAdminClient = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return cachedAdminClient;
}
