import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Info,
  Lock,
  LogIn,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
} from '../components/ui';

export function AdminLoginPage() {
  const {
    isAuthorizedAdmin,
    isSupabaseConfigured,
    isSubmitting,
    authError,
    signIn,
    clearAuthError,
  } = useAdminAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const redirectTarget =
    (location.state as { from?: string } | null)?.from || '/admin';

  if (isAuthorizedAdmin) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || !password) return;
    await signIn(email, password);
  };

  return (
    <Container size="narrow" className="py-10 sm:py-16 space-y-8">
      <div className="space-y-3">
        <Badge variant="gold" icon={<Shield className="h-3.5 w-3.5" />}>
          Restricted Arbiter &amp; Admin Portal
        </Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          Administrator Sign In
        </h1>
        <p className="text-base text-ink-muted leading-relaxed">
          Sign in with an authorised tournament official account provisioned in
          Supabase. Public administrator registration is disabled.
        </p>
      </div>

      {!isSupabaseConfigured && (
        <Card surface="muted" elevation="flat" padding="sm">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-muted">
            <Info
              className="h-4 w-4 text-navy dark:text-gold shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold text-ink">
                Supabase Environment Variables Pending:
              </strong>{' '}
              Configure <span className="font-mono">VITE_SUPABASE_URL</span>,{' '}
              <span className="font-mono">VITE_SUPABASE_ANON_KEY</span>, and
              server-side <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span>{' '}
              to enable live authentication.
            </span>
          </div>
        </Card>
      )}

      <Card padding="lg" elevation="elevated">
        <CardHeader className="border-b border-border-hairline pb-4">
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>Tournament Official Credentials</span>
          </CardTitle>
        </CardHeader>

        <CardContent className="pt-6 space-y-5">
          {authError && (
            <div
              role="alert"
              className="rounded-xl bg-[#14243A] p-4 text-white flex items-start gap-3"
            >
              <AlertTriangle
                className="h-4 w-4 text-[#D7A642] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {authError}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Official Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (authError) clearAuthError();
                }}
                placeholder="arbiter@quadai.edu"
                className="h-11 w-full rounded-lg border border-border-hairline bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (authError) clearAuthError();
                }}
                placeholder="Enter your password"
                className="h-11 w-full rounded-lg border border-border-hairline bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <Link to="/">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  leftIcon={<ArrowLeft className="h-4 w-4" />}
                >
                  Back to Home
                </Button>
              </Link>

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting || !email.trim() || !password}
                leftIcon={<LogIn className="h-4 w-4" />}
              >
                {isSubmitting ? 'Verifying Role...' : 'Sign In to Dashboard'}
              </Button>
            </div>
          </form>

          <div className="border-t border-border-hairline pt-4 flex items-start gap-2.5 text-xs text-ink-muted">
            <ShieldCheck
              className="h-4 w-4 text-gold shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Sessions are verified server-side against your Supabase{' '}
              <span className="font-mono">profiles.role</span> and Row-Level Security
              policies. Standard viewer accounts are denied access.
            </span>
          </div>
        </CardContent>
      </Card>
    </Container>
  );
}
