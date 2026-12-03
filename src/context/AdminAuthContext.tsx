import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from '../lib/supabaseClient';
import {
  verifyAdminSessionApi,
  type AdminProfileInfo,
} from '../services/tournamentApi';

export interface AdminAuthContextValue {
  accessToken: string | null;
  profile: AdminProfileInfo | null;
  isAuthenticated: boolean;
  isAuthorizedAdmin: boolean;
  isSupabaseConfigured: boolean;
  isSubmitting: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  // Strictly held in React memory — never persisted to localStorage or sessionStorage
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<AdminProfileInfo | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isSupabaseConfigured = isSupabaseBrowserConfigured();

  const signOut = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    if (client) {
      await client.auth.signOut().catch(() => undefined);
    }
    setAccessToken(null);
    setProfile(null);
    setAuthError(null);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      const client = getSupabaseBrowserClient();
      if (!client) {
        setAuthError(
          'Supabase authentication is not configured yet. Populate VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.',
        );
        return false;
      }

      setIsSubmitting(true);
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error || !data.session?.access_token) {
          setAuthError(error?.message || 'Invalid email or password.');
          return false;
        }

        const token = data.session.access_token;

        // Mandatory server-side verification — never trust client auth state alone
        try {
          const verified = await verifyAdminSessionApi(token);
          setAccessToken(token);
          setProfile(verified.profile);
          return true;
        } catch (verifyErr) {
          await client.auth.signOut().catch(() => undefined);
          setAccessToken(null);
          setProfile(null);
          setAuthError(
            verifyErr instanceof Error
              ? verifyErr.message
              : 'Your account does not have authorised administrator privileges.',
          );
          return false;
        }
      } catch {
        setAuthError('Unable to reach authentication service.');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [],
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      accessToken,
      profile,
      isAuthenticated: Boolean(accessToken && profile),
      isAuthorizedAdmin: Boolean(
        accessToken &&
          profile &&
          (profile.role === 'admin' || profile.role === 'arbiter'),
      ),
      isSupabaseConfigured,
      isSubmitting,
      authError,
      signIn,
      signOut,
      clearAuthError,
    }),
    [
      accessToken,
      profile,
      isSupabaseConfigured,
      isSubmitting,
      authError,
      signIn,
      signOut,
      clearAuthError,
    ],
  );

  return (
    <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider.');
  }
  return ctx;
}
