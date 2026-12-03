import { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  ClipboardList,
  Download,
  FileSpreadsheet,
  FileText,
  GitMerge,
  Grid2X2,
  ListOrdered,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import type { AdminOverviewSnapshot } from '../../services/tournamentApi';
import type { GroupCode } from '../../types/player';
import {
  buildChampionCertificateData,
  extractReportMetadata,
} from '../../lib/reportExportData';
import {
  downloadChampionCertificatePdf,
  downloadGroupFixturesPdf,
  downloadGroupLeaderboardsPdf,
  downloadKnockoutBracketPdf,
  downloadMatchScoreSheetsPdf,
  downloadOverallLeaderboardPdf,
  downloadPlayerRegistrationPdf,
  downloadTournamentResultsPdf,
} from '../../lib/pdfExports';
import {
  downloadFixturesCsv,
  downloadPlayersCsv,
  downloadResultsCsv,
} from '../../lib/csvExports';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui';

interface AdminReportsPanelProps {
  overview: AdminOverviewSnapshot | null;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}

const SCORE_SHEET_GROUPS: { value: GroupCode | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All Groups (24)' },
  { value: 'A', label: 'Group A (6)' },
  { value: 'B', label: 'Group B (6)' },
  { value: 'C', label: 'Group C (6)' },
  { value: 'D', label: 'Group D (6)' },
];

export function AdminReportsPanel({
  overview,
  onSuccess,
  onError,
}: AdminReportsPanelProps) {
  const [scoreSheetGroup, setScoreSheetGroup] = useState<GroupCode | 'ALL'>('ALL');

  const meta = useMemo(() => extractReportMetadata(overview), [overview]);
  const cert = useMemo(() => buildChampionCertificateData(overview), [overview]);

  const runExport = (label: string, action: () => void) => {
    try {
      action();
      onSuccess?.(`Exported ${label}.`);
    } catch (err) {
      onError?.(
        err instanceof Error ? err.message : `Failed to export ${label}.`,
      );
    }
  };

  const pdfReports = [
    {
      id: 'player-registration',
      title: '1. Player Registration',
      description:
        'Official 16-slot competitor roster with group assignments, seeds, student IDs, and qualification status.',
      icon: Users,
      action: () =>
        runExport('Player Registration PDF', () =>
          downloadPlayerRegistrationPdf(overview),
        ),
    },
    {
      id: 'group-fixtures',
      title: '2. Group Fixtures',
      description:
        'Complete round-robin schedule across Groups A–D with boards, pairings, times, and verified outcomes.',
      icon: CalendarDays,
      action: () =>
        runExport('Group Fixtures PDF', () => downloadGroupFixturesPdf(overview)),
    },
    {
      id: 'group-leaderboards',
      title: '4. Group Leaderboards',
      description:
        'Standings tables for Groups A, B, C, and D with points, W/D/L, tie-breaks, and Top-2 qualification markers.',
      icon: Grid2X2,
      action: () =>
        runExport('Group Leaderboards PDF', () =>
          downloadGroupLeaderboardsPdf(overview),
        ),
    },
    {
      id: 'overall-leaderboard',
      title: '5. Overall Leaderboard',
      description:
        'Tournament-wide 16-player rankings sorted by points, Buchholz, and Sonneborn-Berger tie-breaks.',
      icon: ListOrdered,
      action: () =>
        runExport('Overall Leaderboard PDF', () =>
          downloadOverallLeaderboardPdf(overview),
        ),
    },
    {
      id: 'knockout-bracket',
      title: '6. Knockout Bracket',
      description:
        'Landscape championship bracket diagram and verified match schedule from Quarterfinals to Final.',
      icon: GitMerge,
      action: () =>
        runExport('Knockout Bracket PDF', () =>
          downloadKnockoutBracketPdf(overview),
        ),
    },
    {
      id: 'tournament-results',
      title: '7. Tournament Results',
      description:
        'Official audited ledger of all arbiter-verified Group Stage and Knockout Stage match outcomes.',
      icon: Trophy,
      action: () =>
        runExport('Tournament Results PDF', () =>
          downloadTournamentResultsPdf(overview),
        ),
    },
  ];

  const csvReports = [
    {
      id: 'players-csv',
      title: 'Player List CSV',
      description:
        'RFC 4180 spreadsheet of all 16 tournament slots, student IDs, groups, seeds, and qualification status.',
      action: () =>
        runExport('Player List CSV', () => downloadPlayersCsv(overview)),
    },
    {
      id: 'fixtures-csv',
      title: 'Group Fixtures CSV',
      description:
        'All 24 group-stage pairings with round, board number, scheduled time, match status, and verified outcome.',
      action: () =>
        runExport('Group Fixtures CSV', () => downloadFixturesCsv(overview)),
    },
    {
      id: 'results-csv',
      title: 'Tournament Results CSV',
      description:
        'Strictly verified results across Group Stage and Knockout Stage with winners and timestamps.',
      action: () =>
        runExport('Tournament Results CSV', () => downloadResultsCsv(overview)),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Live Database Summary */}
      <Card padding="md" className="border-gold/30 bg-surface-subtle">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="navy" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                Live Database Snapshot
              </Badge>
              <span className="text-xs font-mono text-ink-muted">
                {meta.season} · {meta.status.toUpperCase()}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-ink">
              {meta.tournamentTitle}
            </h2>
            <p className="text-xs text-ink-muted">
              Date: {meta.eventDateLabel} · Venue: {meta.venue}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
            <div className="rounded-lg border border-border-hairline bg-surface-card px-3 py-2">
              <div className="text-ink-muted">Registered Players</div>
              <div className="text-sm font-bold text-ink">
                {meta.registeredPlayersCount} / {meta.totalSlots}
              </div>
            </div>
            <div className="rounded-lg border border-border-hairline bg-surface-card px-3 py-2">
              <div className="text-ink-muted">Verified Group Matches</div>
              <div className="text-sm font-bold text-ink">
                {meta.verifiedGroupResultsCount} / {meta.totalGroupMatches}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Printable PDF Reports */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Printable Official PDF Reports
            </h3>
            <p className="text-xs text-ink-muted">
              A4 print-ready documents with official QUAD AI branding, page footers, and verified database records.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pdfReports.map((report) => {
            const Icon = report.icon;
            return (
              <Card key={report.id} padding="md" className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy/10 text-navy">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base">{report.title}</CardTitle>
                  </div>
                  <CardDescription className="text-xs pt-1">
                    {report.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    leftIcon={<Download className="h-4 w-4" />}
                    onClick={report.action}
                    disabled={!overview}
                  >
                    Download PDF
                  </Button>
                </CardContent>
              </Card>
            );
          })}

          {/* 3. Match Score Sheets with Group Filter */}
          <Card padding="md" className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy/10 text-navy">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                </div>
                <CardTitle className="text-base">3. Match Score Sheets</CardTitle>
              </div>
              <CardDescription className="text-xs pt-1">
                Printable arbiter scorecards with move notation grid, result checkboxes, and player/arbiter signature lines.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-2.5">
              <label className="block text-[11px] font-medium text-ink-muted">
                Filter by Group
                <select
                  value={scoreSheetGroup}
                  onChange={(e) =>
                    setScoreSheetGroup(e.target.value as GroupCode | 'ALL')
                  }
                  className="mt-1 w-full rounded-lg border border-border-hairline bg-surface-card px-2.5 py-1.5 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-gold/50"
                >
                  {SCORE_SHEET_GROUPS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() =>
                  runExport('Match Score Sheets PDF', () =>
                    downloadMatchScoreSheetsPdf(overview, scoreSheetGroup),
                  )
                }
                disabled={!overview}
              >
                Download Score Sheets PDF
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* CSV Exports */}
      <div className="space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-ink">
            Spreadsheet CSV Exports
          </h3>
          <p className="text-xs text-ink-muted">
            UTF-8 BOM encoded CSV files safe for Excel and Google Sheets.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {csvReports.map((csv) => (
            <Card key={csv.id} padding="md" className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700">
                    <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{csv.title}</CardTitle>
                </div>
                <CardDescription className="text-xs pt-1">
                  {csv.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  leftIcon={<FileText className="h-4 w-4" />}
                  onClick={csv.action}
                  disabled={!overview}
                >
                  Export CSV
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Premium QUAD AI Champion Certificate */}
      <Card padding="lg" chessPattern className="border-gold/40">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold" icon={<Award className="h-3.5 w-3.5" />}>
                Official Championship Credential
              </Badge>
              {cert.isEligible ? (
                <Badge variant="navy">Ready to Issue</Badge>
              ) : (
                <Badge variant="outline">Awaiting Final Result</Badge>
              )}
            </div>
            <h3 className="font-display text-xl font-bold text-ink">
              QUAD AI Champion Certificate
            </h3>
            {cert.isEligible ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-1 text-xs">
                <div>
                  <span className="text-ink-muted">Tournament: </span>
                  <span className="font-semibold text-ink">{cert.tournamentName}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Champion: </span>
                  <span className="font-semibold text-ink">{cert.championName}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Awarded Date: </span>
                  <span className="font-semibold text-ink">{cert.awardedDateLabel}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Certificate No: </span>
                  <span className="font-mono font-semibold text-ink">
                    {cert.certificateNumber}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-muted leading-relaxed">
                {cert.ineligibilityReason}
              </p>
            )}
          </div>

          <div className="shrink-0">
            <Button
              variant="gold"
              size="md"
              leftIcon={<Award className="h-4 w-4" />}
              disabled={!cert.isEligible}
              onClick={() =>
                runExport('QUAD AI Champion Certificate PDF', () =>
                  downloadChampionCertificatePdf(overview),
                )
              }
            >
              Download Champion Certificate
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
