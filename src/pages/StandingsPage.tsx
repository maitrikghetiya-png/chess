import { Link } from 'react-router-dom';
import { ArrowLeft, Download, ShieldCheck, Trophy, Tv } from 'lucide-react';
import {
  downloadGroupLeaderboardsPdf,
  downloadOverallLeaderboardPdf,
} from '../lib/pdfExports';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  RealtimeStatusBar,
} from '../components/ui';
import { LeaderboardTable } from '../components/leaderboard';

export function StandingsPage() {
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const hasLiveResults = Boolean(
    snapshot?.tournament && snapshot.standings.verifiedResultsCount > 0,
  );

  return (
    <Container size="wide" className="py-10 sm:py-14 space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
        <div className="space-y-3 max-w-2xl">
          <Badge variant="gold" icon={<Trophy className="h-3.5 w-3.5" />}>
            Standings
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Championship Standings
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            Official points table and tie-break rankings for the QUAD AI Internal Chess
            Championship 2026.
          </p>
          {isConfigured && (
            <div className="pt-1">
              <RealtimeStatusBar
                connectionStatus={connectionStatus}
                lastSyncedAt={lastSyncedAt}
                lastEventNotice={lastEventNotice}
                isRefreshing={isRefreshing}
                onRefresh={refreshNow}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => downloadOverallLeaderboardPdf(snapshot)}
            disabled={!snapshot?.tournament}
            title={snapshot?.tournament ? 'Download Overall Leaderboard PDF' : 'Connect database to export standings'}
          >
            Overall PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => downloadGroupLeaderboardsPdf(snapshot)}
            disabled={!snapshot?.tournament}
            title={snapshot?.tournament ? 'Download Group Leaderboards PDF' : 'Connect database to export standings'}
          >
            Groups PDF
          </Button>
          <Link to="/leaderboard">
            <Button variant="outline" size="md">
              Group Leaderboards
            </Button>
          </Link>
          <Link to="/spectator">
            <Button variant="primary" size="md" leftIcon={<Tv className="h-4 w-4" />}>
              Spectator TV Display
            </Button>
          </Link>
        </div>
      </div>

      {hasLiveResults && snapshot ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 text-xs font-mono text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              <span>{snapshot.standings.verifiedResultsCount} Arbiter-Verified Results</span>
            </span>
            <span>{snapshot.standings.unverifiedResultsCount} Unverified Excluded</span>
          </div>
          <LeaderboardTable
            rows={snapshot.standings.overallLeaderboard}
            showTieBreaks
          />
        </div>
      ) : (
        <Card padding="lg" chessPattern>
          <CardHeader>
            <CardTitle>Standings Awaiting First Round</CardTitle>
            <CardDescription>
              No verified tournament games have been published yet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm text-ink-muted leading-relaxed">
              Official player rankings, match points, and tie-break calculations will populate
              automatically once verified round results are recorded.
            </p>
            <Link to="/">
              <Button variant="outline" size="md" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to Overview
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
