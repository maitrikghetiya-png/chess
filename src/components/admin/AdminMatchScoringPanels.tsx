import { useState, type FormEvent } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  GitMerge,
  RefreshCw,
  ShieldCheck,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { MatchStatus } from '../../types/fixture';
import type { KnockoutMatchId } from '../../types/knockout';
import type {
  MatchResultOutcome,
  ResultVerificationStatus,
} from '../../types/scoring';
import type { AdminOverviewSnapshot } from '../../services/tournamentApi';
import {
  generateOfficialFixtures,
  recalculateStandingsApi,
  reviewMatchResultApi,
  submitAndVerifyGroupResult,
  submitAndVerifyKnockoutMatch,
  updateFixtureStatusApi,
} from '../../services/tournamentApi';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '../ui';
import { LeaderboardTable } from '../leaderboard';

interface PanelCommonProps {
  overview: AdminOverviewSnapshot;
  accessToken: string;
  isAdmin: boolean;
  onSuccess: (message: string) => Promise<void>;
  onError: (message: string) => void;
}

export function AdminFixturesPanel({
  overview,
  accessToken,
  isAdmin,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const tournamentId = overview.tournament?.id ?? '';
  const [busy, setBusy] = useState(false);

  const handleGenerate = async () => {
    if (!tournamentId) {
      onError('Initialize tournament settings first.');
      return;
    }
    setBusy(true);
    try {
      const res = await generateOfficialFixtures(tournamentId, accessToken);
      await onSuccess(`Generated/verified ${res.count} group-stage round-robin fixtures.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to generate fixtures.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (fixtureCode: string, status: MatchStatus) => {
    if (!tournamentId) return;
    setBusy(true);
    try {
      await updateFixtureStatusApi({ tournamentId, fixtureCode, status }, accessToken);
      await onSuccess(`Updated ${fixtureCode} status to ${status}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update fixture status.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card padding="lg">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>24 Group-Stage Fixtures</span>
          </CardTitle>

          {isAdmin && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={busy || !tournamentId}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={handleGenerate}
            >
              Generate 24 Group Fixtures
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-border-hairline text-xs uppercase tracking-wider text-ink-muted">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Group / Rd</th>
                <th className="py-2 pr-3">Pairing</th>
                <th className="py-2 pr-3">Board</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-hairline">
              {overview.fixtures.map((f) => (
                <tr key={f.id}>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-ink">{f.id}</td>
                  <td className="py-2.5 pr-3 text-ink-muted">
                    Grp {f.groupCode} · R{f.round}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-ink">
                    {f.whitePlayer.displayName} vs {f.blackPlayer.displayName}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-ink-muted">
                    #{f.boardNumber}
                  </td>
                  <td className="py-2.5 text-right">
                    <select
                      aria-label={`Status for ${f.id}`}
                      value={f.status}
                      disabled={busy || !tournamentId}
                      onChange={(e) =>
                        handleStatusChange(f.id, e.target.value as MatchStatus)
                      }
                      className="rounded-md border border-border-hairline bg-canvas px-2 py-1 text-xs text-ink"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="postponed">Postponed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminResultsPanel({
  overview,
  accessToken,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const tournamentId = overview.tournament?.id ?? '';
  const [fixtureCode, setFixtureCode] = useState(
    overview.fixtures[0]?.id ?? 'FIX-A-R1-M1',
  );
  const [outcome, setOutcome] = useState<MatchResultOutcome>('1-0');
  const [verificationStatus, setVerificationStatus] =
    useState<ResultVerificationStatus>('unverified');
  const [busy, setBusy] = useState(false);

  const handleSubmitResult = async (e: FormEvent) => {
    e.preventDefault();
    if (!tournamentId) {
      onError('Initialize tournament settings first.');
      return;
    }
    setBusy(true);
    try {
      await submitAndVerifyGroupResult({
        tournamentId,
        fixtureCode,
        outcome,
        verificationStatus,
        accessToken,
      });
      await onSuccess(
        `Saved ${fixtureCode} result (${outcome}) as ${verificationStatus}.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to submit match result.');
    } finally {
      setBusy(false);
    }
  };

  const handleReview = async (
    resultId: string,
    nextStatus: 'verified' | 'rejected',
  ) => {
    setBusy(true);
    try {
      await reviewMatchResultApi(
        {
          resultId,
          verificationStatus: nextStatus,
          rejectionReason:
            nextStatus === 'rejected' ? 'Rejected by tournament arbiter' : null,
        },
        accessToken,
      );
      await onSuccess(`Result marked as ${nextStatus}; standings updated.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to review result.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>Result Entry &amp; Immediate Verification</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSubmitResult} className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Fixture
              </label>
              <select
                value={fixtureCode}
                onChange={(e) => setFixtureCode(e.target.value)}
                className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
              >
                {overview.fixtures.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id} ({f.whitePlayer.displayName} vs {f.blackPlayer.displayName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Outcome
              </label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as MatchResultOutcome)}
                className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
              >
                <option value="1-0">1-0 (White Wins)</option>
                <option value="0-1">0-1 (Black Wins)</option>
                <option value="1/2-1/2">1/2-1/2 (Draw)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Verification State
              </label>
              <select
                value={verificationStatus}
                onChange={(e) =>
                  setVerificationStatus(e.target.value as ResultVerificationStatus)
                }
                className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
              >
                <option value="unverified">Unverified (Pending Review)</option>
                <option value="verified">Verified (Publish Standings)</option>
              </select>
            </div>

            <Button type="submit" variant="primary" size="md" disabled={busy || !tournamentId}>
              {busy ? 'Submitting...' : 'Record Result'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card padding="lg">
        <CardHeader>
          <CardTitle>Submitted Match Results Queue</CardTitle>
        </CardHeader>
        <CardContent className="pt-4 overflow-x-auto">
          {overview.allMatchResults.length === 0 ? (
            <p className="text-sm text-ink-muted">No match results recorded yet.</p>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border-hairline text-xs uppercase tracking-wider text-ink-muted">
                  <th className="py-2 pr-3">Fixture</th>
                  <th className="py-2 pr-3">Match</th>
                  <th className="py-2 pr-3">Outcome</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-hairline">
                {overview.allMatchResults.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-ink">
                      {r.fixtureCode}
                    </td>
                    <td className="py-2.5 pr-3 text-ink">
                      {r.whiteName} vs {r.blackName}
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-ink">
                      {r.outcome}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        variant={
                          r.verificationStatus === 'verified'
                            ? 'gold'
                            : r.verificationStatus === 'unverified'
                              ? 'navy'
                              : 'outline'
                        }
                      >
                        {r.verificationStatus}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                      {r.verificationStatus === 'unverified' && (
                        <>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={busy}
                            leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            onClick={() => handleReview(r.id, 'verified')}
                          >
                            Verify
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            leftIcon={<XCircle className="h-3.5 w-3.5" />}
                            onClick={() => handleReview(r.id, 'rejected')}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminLeaderboardPanel({
  overview,
  accessToken,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const tournamentId = overview.tournament?.id ?? '';
  const [busy, setBusy] = useState(false);

  const handleRecalculate = async () => {
    if (!tournamentId) {
      onError('Initialize tournament settings first.');
      return;
    }
    setBusy(true);
    try {
      await recalculateStandingsApi(tournamentId, accessToken);
      await onSuccess('Server-side standings & knockout qualifiers recalculated.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to recalculate standings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card padding="md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <Trophy className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Authoritative Standings Engine</span>
            </h2>
            <p className="text-xs text-ink-muted">
              Only verified match results enter official standings and tie-break calculations.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={busy || !tournamentId}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={handleRecalculate}
          >
            {busy ? 'Recalculating...' : 'Recalculate Server Standings'}
          </Button>
        </div>
      </Card>

      <LeaderboardTable rows={overview.standings.overallLeaderboard} showTieBreaks />
    </div>
  );
}

export function AdminKnockoutPanel({
  overview,
  accessToken,
  onSuccess,
  onError,
}: PanelCommonProps) {
  const tournamentId = overview.tournament?.id ?? '';
  const [matchCode, setMatchCode] = useState<KnockoutMatchId>('QF1');
  const [outcome, setOutcome] = useState<MatchResultOutcome>('1-0');
  const [playoffFormat, setPlayoffFormat] = useState('Rapid 5+3 Tiebreak');
  const [playoffOutcome, setPlayoffOutcome] = useState<'1-0' | '0-1'>('1-0');
  const [busy, setBusy] = useState(false);

  const handleVerifyKnockout = async (e: FormEvent) => {
    e.preventDefault();
    if (!tournamentId) {
      onError('Initialize tournament settings first.');
      return;
    }
    setBusy(true);
    try {
      await submitAndVerifyKnockoutMatch({
        tournamentId,
        matchCode,
        outcome,
        playoff:
          outcome === '1/2-1/2'
            ? { format: playoffFormat, outcome: playoffOutcome }
            : null,
        verificationStatus: 'verified',
        accessToken,
      });
      await onSuccess(`Verified knockout match ${matchCode} (${outcome}).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to verify knockout match.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card padding="lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitMerge className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>Knockout Match Verification</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          {!overview.knockout.isQualificationReady && (
            <p className="text-xs text-ink-muted rounded-lg bg-surface-muted p-3">
              {overview.knockout.qualificationBlockReason}
            </p>
          )}

          <form onSubmit={handleVerifyKnockout} className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Knockout Match
              </label>
              <select
                value={matchCode}
                onChange={(e) => setMatchCode(e.target.value as KnockoutMatchId)}
                className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
              >
                {overview.knockout.orderedMatches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} — {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1">
                Regulation Outcome
              </label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as MatchResultOutcome)}
                className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
              >
                <option value="1-0">1-0 (White Advances)</option>
                <option value="0-1">0-1 (Black Advances)</option>
                <option value="1/2-1/2">1/2-1/2 (Requires Playoff)</option>
              </select>
            </div>

            {outcome === '1/2-1/2' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    Playoff Format
                  </label>
                  <input
                    type="text"
                    required
                    value={playoffFormat}
                    onChange={(e) => setPlayoffFormat(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1">
                    Playoff Winner
                  </label>
                  <select
                    value={playoffOutcome}
                    onChange={(e) => setPlayoffOutcome(e.target.value as '1-0' | '0-1')}
                    className="h-10 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-ink"
                  >
                    <option value="1-0">1-0 (White Wins Playoff)</option>
                    <option value="0-1">0-1 (Black Wins Playoff)</option>
                  </select>
                </div>
              </>
            )}

            <div className="sm:col-span-4 flex justify-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={busy || !overview.knockout.isQualificationReady}
              >
                {busy ? 'Verifying...' : 'Verify & Advance Winner'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {overview.knockout.orderedMatches.map((m) => (
          <Card key={m.id} padding="sm">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-bold text-ink">
                {m.id} · {m.title}
              </span>
              <Badge variant={m.status === 'completed' ? 'gold' : 'neutral'}>
                {m.status}
              </Badge>
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">
              {m.whitePlayer?.displayName ?? m.whitePlaceholder} vs{' '}
              {m.blackPlayer?.displayName ?? m.blackPlaceholder}
            </p>
            {m.resultDisplay && (
              <p className="mt-1 font-mono text-xs font-semibold text-ink">
                Result: {m.resultDisplay}
              </p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
