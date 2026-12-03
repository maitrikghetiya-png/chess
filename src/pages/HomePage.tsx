import { useMemo } from 'react';
import { TOURNAMENT_CONFIG, type TournamentConfig } from '../config/tournamentConfig';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import type { GroupCode } from '../types/player';
import type {
  ChampionRecord,
  FixtureItem,
  GroupPreview,
  LeaderboardEntry,
  MatchResultItem,
} from '../types/tournament';
import {
  ChampionshipTimelineSection,
  FixturesAndResultsSection,
  GroupPreviewsSection,
  HeroSection,
  LeaderboardAndAnnouncementsSection,
  TournamentFormatRulesSection,
  TournamentOverviewSection,
  WinnerShowcaseSection,
} from '../components/home';
import { Container, RealtimeStatusBar } from '../components/ui';

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];

export function HomePage() {
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const liveTournament = snapshot?.tournament ?? null;

  const heroConfig: TournamentConfig = useMemo(() => {
    if (!liveTournament) return TOURNAMENT_CONFIG;
    return {
      ...TOURNAMENT_CONFIG,
      title: liveTournament.title || TOURNAMENT_CONFIG.title,
      tagline: liveTournament.tagline || TOURNAMENT_CONFIG.tagline,
      season: liveTournament.season || TOURNAMENT_CONFIG.season,
      startDateIso: liveTournament.startDate ?? TOURNAMENT_CONFIG.startDateIso,
      venue: liveTournament.venue ?? TOURNAMENT_CONFIG.venue,
    };
  }, [liveTournament]);

  const groupPreviews: GroupPreview[] | undefined = useMemo(() => {
    if (!snapshot || !liveTournament) return undefined;
    return GROUP_CODES.map((code) => {
      const players = snapshot.slots
        .filter((s) => s.groupCode === code && s.isRegistered)
        .sort((a, b) => a.seedNumber - b.seedNumber)
        .map((s) => (s.isRegistered ? s.name : ''));

      return {
        id: `group-${code.toLowerCase()}`,
        name: `Group ${code}`,
        code,
        capacity: 4,
        qualifiersCount: 2,
        matchesCount: 6,
        players,
      };
    });
  }, [snapshot, liveTournament]);

  const upcomingFixtures: FixtureItem[] | undefined = useMemo(() => {
    if (!snapshot || !liveTournament) return undefined;
    return snapshot.fixtures
      .filter((f) => f.status === 'scheduled' || f.status === 'in_progress')
      .map((f) => ({
        id: f.id,
        round: `Round ${f.round}`,
        groupOrStage: `Group ${f.groupCode} · Board ${f.boardNumber}`,
        whitePlayer: f.whitePlayer.displayName,
        blackPlayer: f.blackPlayer.displayName,
        scheduledAt: f.scheduledTimeLabel,
        boardNumber: f.boardNumber,
      }));
  }, [snapshot, liveTournament]);

  const publishedResults: MatchResultItem[] | undefined = useMemo(() => {
    if (!snapshot || !liveTournament) return undefined;
    const fixtureById = new Map(snapshot.fixtures.map((f) => [f.id, f]));
    // Strictly map verifiedResults only — unverified or rejected results never enter public state
    return snapshot.verifiedResults
      .filter((r) => r.verificationStatus === 'verified')
      .map((r) => {
        const fixture = fixtureById.get(r.fixtureId);
        return {
          id: r.fixtureId,
          round: fixture ? `Group ${fixture.groupCode} · Round ${fixture.round}` : r.fixtureId,
          whitePlayer: fixture?.whitePlayer.displayName ?? 'White',
          blackPlayer: fixture?.blackPlayer.displayName ?? 'Black',
          result: r.outcome,
          publishedAt: r.verifiedAt ?? r.submittedAt ?? '',
        };
      });
  }, [snapshot, liveTournament]);

  const leaderboardEntries: LeaderboardEntry[] | undefined = useMemo(() => {
    if (!snapshot || !liveTournament) return undefined;
    if (snapshot.standings.verifiedResultsCount === 0) return [];
    return snapshot.standings.overallLeaderboard
      .filter((row) => row.isRegistered)
      .map((row) => ({
        rank: row.rank,
        playerName: row.displayName,
        groupCode: row.groupCode,
        played: row.played,
        points: row.points,
      }));
  }, [snapshot, liveTournament]);

  const championRecord: ChampionRecord | null | undefined = useMemo(() => {
    if (!snapshot || !liveTournament) return undefined;
    const champ = snapshot.knockout.champion;
    if (!champ) return null;
    const finalMatch = snapshot.knockout.matches.FINAL;
    return {
      playerName: champ.displayName,
      groupCode: champ.groupCode,
      finalScore: finalMatch?.resultDisplay || 'Champion',
      season: liveTournament.season || TOURNAMENT_CONFIG.season,
    };
  }, [snapshot, liveTournament]);

  return (
    <div>
      <HeroSection config={heroConfig} />
      {isConfigured && (
        <div className="border-b border-border-hairline bg-surface-muted/40 py-2.5">
          <Container size="wide" className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-muted">
              Live Official Championship Feed · Verified Results Only
            </span>
            <RealtimeStatusBar
              connectionStatus={connectionStatus}
              lastSyncedAt={lastSyncedAt}
              lastEventNotice={lastEventNotice}
              isRefreshing={isRefreshing}
              onRefresh={refreshNow}
              compact
            />
          </Container>
        </div>
      )}
      <TournamentOverviewSection />
      <TournamentFormatRulesSection />
      <GroupPreviewsSection groups={groupPreviews} />
      <FixturesAndResultsSection
        fixtures={upcomingFixtures}
        results={publishedResults}
      />
      <LeaderboardAndAnnouncementsSection
        entries={leaderboardEntries}
        announcements={snapshot && liveTournament ? snapshot.announcements : undefined}
      />
      <ChampionshipTimelineSection />
      <WinnerShowcaseSection champion={championRecord} />
    </div>
  );
}
