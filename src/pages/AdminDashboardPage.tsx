import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  FileText,
  GitMerge,
  Grid2X2,
  LogOut,
  Megaphone,
  RefreshCw,
  Settings,
  Shield,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  fetchAdminOverviewApi,
  type AdminOverviewSnapshot,
} from '../services/tournamentApi';
import { Badge, Button, Card, CardContent, Container } from '../components/ui';
import {
  AdminGroupsPanel,
  AdminPlayersPanel,
} from '../components/admin/AdminRosterGroupPanels';
import {
  AdminFixturesPanel,
  AdminKnockoutPanel,
  AdminLeaderboardPanel,
  AdminResultsPanel,
} from '../components/admin/AdminMatchScoringPanels';
import {
  AdminAnnouncementsPanel,
  AdminAuditLogsPanel,
  AdminSettingsPanel,
} from '../components/admin/AdminOperationsPanels';
import { AdminReportsPanel } from '../components/admin/AdminReportsPanel';

type AdminTab =
  | 'players'
  | 'groups'
  | 'fixtures'
  | 'results'
  | 'leaderboard'
  | 'knockout'
  | 'announcements'
  | 'reports'
  | 'settings'
  | 'audit';

const TABS: { id: AdminTab; label: string; icon: typeof Users }[] = [
  { id: 'players', label: 'Players', icon: Users },
  { id: 'groups', label: 'Groups', icon: Grid2X2 },
  { id: 'fixtures', label: 'Fixtures', icon: CalendarDays },
  { id: 'results', label: 'Results & Verify', icon: ShieldCheck },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'knockout', label: 'Knockout', icon: GitMerge },
  { id: 'reports', label: 'Reports & Exports', icon: Download },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'audit', label: 'Audit Logs', icon: FileText },
];

export function AdminDashboardPage() {
  const { accessToken, profile, signOut } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('players');
  const [overview, setOverview] = useState<AdminOverviewSnapshot | null>(null);
  const [isConfigured, setIsConfigured] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!accessToken) return;
    setIsLoading(true);
    try {
      const res = await fetchAdminOverviewApi(accessToken);
      setIsConfigured(res.configured);
      setOverview(res.data);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to load admin workspace.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSuccess = async (message: string) => {
    setFeedback({ type: 'success', message });
    await loadOverview();
  };

  const handleError = (message: string) => {
    setFeedback({ type: 'error', message });
  };

  const isAdmin = profile?.role === 'admin';
  const registeredCount =
    overview?.slots.filter((s) => s.isRegistered).length ?? 0;
  const pendingReviewCount =
    overview?.allMatchResults.filter((r) => r.verificationStatus === 'unverified')
      .length ?? 0;

  return (
    <Container size="wide" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="gold" icon={<Shield className="h-3.5 w-3.5" />}>
              {profile?.role === 'admin' ? 'Administrator' : 'Tournament Arbiter'}
            </Badge>
            <span className="text-xs font-mono text-ink-muted">
              {profile?.email}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Championship Administration
          </h1>
          <p className="text-sm text-ink-muted">
            Manage 16 tournament slots, groups, fixtures, arbiter verification,
            knockout progression, announcements, and audit history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void loadOverview()}
          >
            Refresh
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
            onClick={() => void signOut()}
          >
            Sign Out
          </Button>
        </div>
      </div>

      {feedback && (
        <Card
          surface={feedback.type === 'error' ? 'navy' : 'muted'}
          padding="sm"
          elevation="flat"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            {feedback.type === 'error' ? (
              <AlertTriangle
                className="h-4 w-4 text-[#D7A642] shrink-0"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="h-4 w-4 text-gold shrink-0"
                aria-hidden="true"
              />
            )}
            <span
              className={
                feedback.type === 'error' ? 'text-white' : 'font-medium text-ink'
              }
            >
              {feedback.message}
            </span>
          </div>
        </Card>
      )}

      {overview && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Card padding="sm">
            <p className="text-xs text-ink-muted">Registered Slots</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
              {registeredCount}/16
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs text-ink-muted">Verified Results</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
              {overview.verifiedResults.length}/24
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs text-ink-muted">Pending Verification</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-gold">
              {pendingReviewCount}
            </p>
          </Card>
          <Card padding="sm">
            <p className="text-xs text-ink-muted">Knockout Status</p>
            <p className="mt-1 font-mono text-sm font-bold text-ink">
              {overview.knockout.champion
                ? `Champion: ${overview.knockout.champion.displayName}`
                : overview.knockout.isQualificationReady
                  ? 'Qualifiers Locked'
                  : 'Group Stage'}
            </p>
          </Card>
        </div>
      )}

      <nav
        aria-label="Admin dashboard modules"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border-hairline bg-surface p-1.5 shadow-card"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                active
                  ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                  : 'text-ink-muted hover:text-ink hover:bg-surface-muted',
              ].join(' ')}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {isLoading || !overview || !accessToken ? (
        <Card padding="lg">
          <CardContent className="text-sm text-ink-muted">
            {!isConfigured
              ? 'Configure Supabase credentials to persist changes.'
              : 'Loading tournament administration state...'}
          </CardContent>
        </Card>
      ) : (
        <>
          {activeTab === 'players' && (
            <AdminPlayersPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'groups' && (
            <AdminGroupsPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'fixtures' && (
            <AdminFixturesPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'results' && (
            <AdminResultsPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'leaderboard' && (
            <AdminLeaderboardPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'knockout' && (
            <AdminKnockoutPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'announcements' && (
            <AdminAnnouncementsPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'settings' && (
            <AdminSettingsPanel
              overview={overview}
              accessToken={accessToken}
              isAdmin={isAdmin}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          )}
          {activeTab === 'reports' && (
            <AdminReportsPanel
              overview={overview}
              onSuccess={(msg) => setFeedback({ type: 'success', message: msg })}
              onError={handleError}
            />
          )}
          {activeTab === 'audit' && <AdminAuditLogsPanel overview={overview} />}
        </>
      )}
    </Container>
  );
}
