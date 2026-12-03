const PLACEHOLDER_TOKENS = [
  'your-project-ref',
  'your-supabase',
  'MY_SUPABASE',
];

const SUPABASE_SERVICE_PATH_PREFIXES = [
  '/rest/v1',
  '/auth/v1',
  '/realtime/v1',
  '/storage/v1',
  '/functions/v1',
  '/graphql/v1',
];

/**
 * Normalizes a Supabase project URL so accidentally pasted subpaths (e.g. `/rest/v1/`),
 * trailing slashes, or surrounding quotes never cause PostgREST `PGRST125` path errors.
 */
export function normalizeSupabaseUrl(rawValue: string | undefined | null): string | null {
  if (!rawValue) return null;
  const cleaned = rawValue.trim().replace(/^["']+|["']+$/g, '').trim();
  if (!cleaned) return null;

  for (const token of PLACEHOLDER_TOKENS) {
    if (cleaned.includes(token)) {
      return null;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(cleaned);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  // Dashboard links are web pages, not PostgREST/Auth API endpoints
  if (parsed.hostname === 'supabase.com' || parsed.hostname === 'www.supabase.com') {
    return null;
  }

  const lowerPath = parsed.pathname.toLowerCase();
  const isHostedSupabase =
    parsed.hostname.endsWith('.supabase.co') ||
    parsed.hostname.endsWith('.supabase.in');
  const hasServiceSubpath = SUPABASE_SERVICE_PATH_PREFIXES.some((prefix) =>
    lowerPath.startsWith(prefix),
  );

  if (isHostedSupabase || hasServiceSubpath) {
    return parsed.origin;
  }

  const trimmedPath = parsed.pathname.replace(/\/+$/, '');
  return trimmedPath ? `${parsed.origin}${trimmedPath}` : parsed.origin;
}

export function isValidSupabaseKey(rawKey: string | undefined | null): string | null {
  if (!rawKey) return null;
  const cleaned = rawKey.trim().replace(/^["']+|["']+$/g, '').trim();
  if (
    !cleaned ||
    cleaned.includes('your-supabase-service-role-key') ||
    cleaned.includes('your-supabase-anon-key')
  ) {
    return null;
  }
  return cleaned;
}
