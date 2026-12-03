import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Download,
  FileSpreadsheet,
  GitMerge,
  Info,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trophy,
  Tv,
} from 'lucide-react';
import { TOURNAMENT_CONFIG } from '../config/tournamentConfig';
import { DEMO_SIXTEEN_SLOTS, EMPTY_SIXTEEN_SLOTS } from '../data/demoPlayers';
import {
  OFFICIAL_KNOCKOUT_SUBMISSIONS,
  OFFICIAL_SUBMITTED_RESULTS,
  SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS,
  SIMULATION_KNOCKOUT_COMPLETED,
  SIMULATION_KNOCKOUT_QF_DRAW,
} from '../data/tournamentResults';
import { generateGroupStageFixtures } from '../engine/fixtureGenerator';
import { buildKnockoutBracket } from '../engine/knockoutEngine';
import { calculateTournamentStandings } from '../engine/scoringEngine';
import { useTournamentSnapshot } from '../hooks/useTournamentSnapshot';
import { buildChampionCertificateData } from '../lib/reportExportData';
import {
  downloadChampionCertificatePdf,
  downloadKnockoutBracketPdf,
  downloadTournamentResultsPdf,
} from '../lib/pdfExports';
import { downloadResultsCsv } from '../lib/csvExports';
import type { KnockoutMatchId } from '../types/knockout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Container,
  RealtimeStatusBar,
} from '../components/ui';
import {
  KnockoutBracket,
  KnockoutChampionShowcase,
  KnockoutMatchInspector,
} from '../components/knockout';

type BracketDatasetMode = 'official' | 'qf_playoff' | 'completed';

const IS_PRODUCTION = import.meta.env.PROD;

export function KnockoutPage() {
  const [datasetMode, setDatasetMode] = useState<BracketDatasetMode>('official');
  const [selectedMatchId, setSelectedMatchId] = useState<KnockoutMatchId>('QF1');
  const {
    snapshot,
    isConfigured,
    connectionStatus,
    lastSyncedAt,
    lastEventNotice,
    isRefreshing,
    refreshNow,
  } = useTournamentSnapshot();

  const activeMode: BracketDatasetMode = IS_PRODUCTION ? 'official' : datasetMode;

  const activeSlots = useMemo(
    () => (activeMode === 'official' ? EMPTY_SIXTEEN_SLOTS : DEMO_SIXTEEN_SLOTS),
    [activeMode],
  );

  const activeFixtures = useMemo(
    () =>
      generateGroupStageFixtures({
        slots: activeSlots,
        baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
      }),
    [activeSlots],
  );

  const activeGroupResults = useMemo(
    () =>
      activeMode === 'official'
        ? OFFICIAL_SUBMITTED_RESULTS
        : SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS,
    [activeMode],
  );

  const activeKnockoutSubmissions = useMemo(() => {
    if (activeMode === 'qf_playoff') return SIMULATION_KNOCKOUT_QF_DRAW;
    if (activeMode === 'completed') return SIMULATION_KNOCKOUT_COMPLETED;
    return OFFICIAL_KNOCKOUT_SUBMISSIONS;
  }, [activeMode]);

  const standings = useMemo(
    () =>
      calculateTournamentStandings({
        slots: activeSlots,
        fixtures: activeFixtures,
        results: activeGroupResults,
      }),
    [activeSlots, activeFixtures, activeGroupResults],
  );

  const computedBracket = useMemo(
    () => buildKnockoutBracket(standings, activeKnockoutSubmissions),
    [standings, activeKnockoutSubmissions],
  );

  const bracket =
    activeMode === 'official' && snapshot?.tournament
      ? snapshot.knockout
      : computedBracket;

  const selectedMatch = bracket.matches[selectedMatchId];

  const handleModeChange = (nextMode: BracketDatasetMode) => {
    setDatasetMode(nextMode);
    if (nextMode === 'completed') {
      setSelectedMatchId('FINAL');
    } else {
      setSelectedMatchId('QF1');
    }
  };

  return (
    <Container size="wide" className="py-10 sm:py-14 space-y-8">
      {/* Header & Dev Simulation Selector */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-border-hairline pb-8">
        <div className="space-y-3 max-w-2xl">
          <Badge variant="navy" icon={<GitMerge className="h-3.5 w-3.5" />}>
            Elimination Stage · Top 8 Qualifiers
          </Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Knockout Championship Bracket
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            The top two verified finishers from Groups A, B, C, and D advance to the
            single-elimination quarter-finals, semi-finals, third-place match, and
            championship final.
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

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          {!IS_PRODUCTION && (
            <div
              role="group"
              aria-label="Development knockout simulation state"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border-hairline bg-surface p-1 shadow-card"
            >
              <button
                type="button"
                onClick={() => handleModeChange('official')}
                className={[
                  'rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  activeMode === 'official'
                    ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                    : 'text-ink-muted hover:text-ink',
                ].join(' ')}
              >
                Live Official State
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('qf_playoff')}
                className={[
                  'rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  activeMode === 'qf_playoff'
                    ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                    : 'text-ink-muted hover:text-ink',
                ].join(' ')}
              >
                Dev: QF Draw & Playoff
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('completed')}
                className={[
                  'rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  activeMode === 'completed'
                    ? 'bg-navy text-white dark:bg-gold dark:text-navy-950'
                    : 'text-ink-muted hover:text-ink',
                ].join(' ')}
              >
                Dev: Completed Bracket
              </button>
            </div>
          )}

          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => downloadKnockoutBracketPdf(snapshot)}
            disabled={!snapshot?.tournament}
            title={snapshot?.tournament ? 'Download Knockout Bracket PDF' : 'Connect database to export live bracket'}
          >
            Bracket PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => downloadTournamentResultsPdf(snapshot)}
            disabled={!snapshot?.tournament}
            title={snapshot?.tournament ? 'Download Tournament Results PDF' : 'Connect database to export live results'}
          >
            Results PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
            onClick={() => downloadResultsCsv(snapshot)}
            disabled={!snapshot?.tournament}
            title={snapshot?.tournament ? 'Export Verified Results CSV' : 'Connect database to export live results'}
          >
            Results CSV
          </Button>
          {buildChampionCertificateData(snapshot).isEligible && (
            <Button
              variant="gold"
              size="sm"
              leftIcon={<Award className="h-3.5 w-3.5" />}
              onClick={() => downloadChampionCertificatePdf(snapshot)}
            >
              Champion Certificate
            </Button>
          )}

          <Link to="/spectator">
            <Button variant="outline" size="md" leftIcon={<Tv className="h-4 w-4" />}>
              TV Display
            </Button>
          </Link>

          <Link to="/leaderboard">
            <Button
              variant="outline"
              size="md"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              View Standings
            </Button>
          </Link>
        </div>
      </div>

      {/* Champion & Podium Showcase */}
      <KnockoutChampionShowcase
        champion={bracket.champion}
        runnerUp={bracket.runnerUp}
        thirdPlace={bracket.thirdPlace}
      />

      {/* Qualification / Playoff / Validation Status Banners */}
      <div className="space-y-3">
        <Card surface="muted" elevation="flat" padding="sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-muted">
              <Info
                className="h-4 w-4 text-navy dark:text-gold shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {bracket.isQualificationReady ? (
                  <>
                    <strong className="font-semibold text-ink">
                      Knockout Seeding Verified:
                    </strong>{' '}
                    All 24 group-stage matches are verified and all 8 qualifier slots
                    (A1–D2) are locked without ties. Click any match card below to inspect
                    player details and advancement paths.
                  </>
                ) : (
                  <>
                    <strong className="font-semibold text-ink">
                      Group Stage Qualification Pending:
                    </strong>{' '}
                    {bracket.qualificationBlockReason}
                  </>
                )}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 text-xs font-mono tabular-nums text-ink-muted whitespace-nowrap shrink-0">
              <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              <span>{bracket.qualifiers.length}/8 Qualifiers Locked</span>
            </div>
          </div>
        </Card>

        {bracket.playoffRequiredMatches.length > 0 && (
          <Card surface="navy" elevation="elevated" padding="sm">
            <div className="flex items-start gap-3">
              <Scale
                className="h-5 w-5 text-[#D7A642] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  Knockout Playoff Required ({bracket.playoffRequiredMatches.join(', ')})
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Drawn knockout matches cannot advance players automatically or randomly.
                  An arbiter must record a configured tiebreak playoff with a decisive
                  winner (<span className="font-mono">1-0</span> or{' '}
                  <span className="font-mono">0-1</span>) before the next round opens.
                </p>
              </div>
            </div>
          </Card>
        )}

        {bracket.validationIssues.length > 0 && (
          <Card padding="sm" elevation="flat">
            <CardContent className="flex items-start gap-3 text-xs text-ink">
              <ShieldAlert
                className="h-4 w-4 text-[#8A6112] dark:text-[#E8BD61] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">
                  Blocked Invalid / Duplicate Advancement Submissions
                </p>
                {bracket.validationIssues.map((issue, idx) => (
                  <p key={`${issue.matchId}-${idx}`} className="text-ink-muted">
                    [{issue.matchId}] {issue.reason}
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Verified 8 Qualifiers Strip */}
      {bracket.isQualificationReady && (
        <section aria-label="Qualified players" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <Trophy className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>Qualified Quarter-Finalists (8)</span>
            </h2>
            <span className="text-xs font-mono text-ink-muted">
              Cross-Group Bracket: A×B &amp; C×D
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {bracket.qualifiers.map((q) => (
              <div
                key={q.seedLabel}
                className="rounded-lg border border-border-hairline bg-surface px-3 py-2.5 shadow-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] font-bold text-[#8A6112] dark:text-[#E8BD61]">
                    {q.seedLabel}
                  </span>
                  <span className="font-mono text-[10px] text-ink-subtle">
                    Grp {q.groupCode}
                  </span>
                </div>
                <p className="truncate text-xs font-semibold text-ink">
                  {q.displayName}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Bracket */}
      <section aria-label="Interactive knockout bracket" className="space-y-4">
        <KnockoutBracket
          bracket={bracket}
          selectedMatchId={selectedMatchId}
          onSelectMatch={(match) => setSelectedMatchId(match.id)}
        />
      </section>

      {/* Selected Match Inspector */}
      <section aria-label="Selected knockout match details" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink">
            Selected Match Details
          </h2>
          <span className="text-xs font-mono text-ink-subtle">
            Inspecting {selectedMatch.id}
          </span>
        </div>

        <KnockoutMatchInspector
          match={selectedMatch}
          isQualificationReady={bracket.isQualificationReady}
        />
      </section>

      {/* Knockout Format & Playoff Policy Reference */}
      <Card surface="muted" elevation="flat" padding="md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-ink-muted leading-relaxed">
            <AlertTriangle
              className="h-4 w-4 text-gold shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Bracket Progression Rules: QF1 (A1 vs B2) feeds SF1 vs QF3 (C1 vs D2);
              QF2 (B1 vs A2) feeds SF2 vs QF4 (D1 vs C2). Semi-final losers contest
              the Third-Place Match while winners contest the Championship Final. Drawn
              knockout games always require a configured playoff.
            </span>
          </div>
          <Link to="/rules" className="shrink-0">
            <Button variant="ghost" size="sm">
              Tournament Rules
            </Button>
          </Link>
        </div>
      </Card>
    </Container>
  );
}
