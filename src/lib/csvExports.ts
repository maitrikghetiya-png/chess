import type { PublicTournamentSnapshot } from '../services/tournamentApi.ts';
import {
  buildGroupFixturesRows,
  buildPlayerRegistrationRows,
  buildVerifiedTournamentResults,
} from './reportExportData.ts';

/**
 * Escapes a single CSV cell per RFC 4180 and mitigates CSV formula injection
 * on user-entered text fields.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export function serializeCsv(
  headers: readonly string[],
  rows: readonly (readonly (string | number | null | undefined)[])[],
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

export function buildPlayersCsv(snapshot: PublicTournamentSnapshot | null): string {
  const rows = buildPlayerRegistrationRows(snapshot);
  const headers = [
    'Slot',
    'Group',
    'Seed',
    'Status',
    'Student ID',
    'Player Name',
    'Qualification Status',
  ];
  return serializeCsv(
    headers,
    rows.map((r) => [
      r.slotNumber,
      r.groupCode,
      r.seedNumber,
      r.registrationState,
      r.studentId,
      r.fullName,
      r.qualificationStatus,
    ]),
  );
}

export function buildFixturesCsv(snapshot: PublicTournamentSnapshot | null): string {
  const rows = buildGroupFixturesRows(snapshot);
  const headers = [
    'Fixture ID',
    'Group',
    'Round',
    'Board',
    'Scheduled Time',
    'White Player',
    'White Student ID',
    'Black Player',
    'Black Student ID',
    'Match Status',
    'Verified Outcome',
  ];
  return serializeCsv(
    headers,
    rows.map((r) => [
      r.fixtureId,
      r.groupCode,
      r.round,
      r.boardNumber,
      r.scheduledTimeLabel,
      r.whiteName,
      r.whiteStudentId,
      r.blackName,
      r.blackStudentId,
      r.matchStatus,
      r.verifiedOutcome,
    ]),
  );
}

export function buildResultsCsv(snapshot: PublicTournamentSnapshot | null): string {
  const rows = buildVerifiedTournamentResults(snapshot);
  const headers = [
    'Stage',
    'Match Code',
    'Group / Round',
    'White Player',
    'White Student ID',
    'Black Player',
    'Black Student ID',
    'Verified Outcome',
    'Winner',
    'Verified At',
    'Notes',
  ];
  return serializeCsv(
    headers,
    rows.map((r) => [
      r.stage,
      r.matchCode,
      r.groupOrRound,
      r.whiteName,
      r.whiteStudentId,
      r.blackName,
      r.blackStudentId,
      r.outcome,
      r.winnerName,
      r.verifiedAtLabel,
      r.note,
    ]),
  );
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const bom = '\uFEFF';
  const blob = new Blob([bom, csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function downloadPlayersCsv(snapshot: PublicTournamentSnapshot | null): void {
  triggerCsvDownload('quad-ai-players-2026.csv', buildPlayersCsv(snapshot));
}

export function downloadFixturesCsv(snapshot: PublicTournamentSnapshot | null): void {
  triggerCsvDownload('quad-ai-fixtures-2026.csv', buildFixturesCsv(snapshot));
}

export function downloadResultsCsv(snapshot: PublicTournamentSnapshot | null): void {
  triggerCsvDownload('quad-ai-results-2026.csv', buildResultsCsv(snapshot));
}
