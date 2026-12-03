import assert from 'node:assert/strict';
import test from 'node:test';
import { TOURNAMENT_CONFIG } from '../../config/tournamentConfig.ts';
import { DEMO_SIXTEEN_SLOTS } from '../../data/demoPlayers.ts';
import {
  SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS,
  SIMULATION_KNOCKOUT_COMPLETED,
} from '../../data/tournamentResults.ts';
import { generateGroupStageFixtures } from '../../engine/fixtureGenerator.ts';
import { buildKnockoutBracket } from '../../engine/knockoutEngine.ts';
import { calculateTournamentStandings } from '../../engine/scoringEngine.ts';
import type { PublicTournamentSnapshot } from '../../services/tournamentApi.ts';
import {
  buildFixturesCsv,
  buildPlayersCsv,
  buildResultsCsv,
  escapeCsvCell,
} from '../csvExports.ts';
import {
  createChampionCertificatePdf,
  createGroupFixturesPdf,
  createGroupLeaderboardsPdf,
  createKnockoutBracketPdf,
  createMatchScoreSheetsPdf,
  createOverallLeaderboardPdf,
  createPlayerRegistrationPdf,
  createTournamentResultsPdf,
} from '../pdfExports.ts';
import {
  buildChampionCertificateData,
  buildGroupFixturesRows,
  buildMatchScoreSheets,
  buildPlayerRegistrationRows,
  buildVerifiedTournamentResults,
} from '../reportExportData.ts';

function createTestSnapshot(options?: {
  completedKnockout?: boolean;
  includeUnverifiedResult?: boolean;
}): PublicTournamentSnapshot {
  const slots = DEMO_SIXTEEN_SLOTS;
  const fixtures = generateGroupStageFixtures({
    slots,
    baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
  });

  const baseResults = [...SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS];
  if (options?.includeUnverifiedResult) {
    baseResults.push({
      fixtureId: fixtures[0].id,
      outcome: '0-1',
      verificationStatus: 'unverified',
      submittedAt: '2026-06-15T10:00:00.000Z',
    });
  }

  const standings = calculateTournamentStandings({
    slots,
    fixtures,
    results: baseResults,
  });

  const knockout = buildKnockoutBracket(
    standings,
    options?.completedKnockout ? SIMULATION_KNOCKOUT_COMPLETED : [],
  );

  return {
    tournament: {
      id: 'tourney-2026-001',
      slug: 'quad-ai-2026',
      title: 'QUAD AI Chess Championship 2026',
      tagline: '16 Players · 4 Groups · Knockout Crown',
      season: '2026',
      status: options?.completedKnockout ? 'completed' : 'active',
      startDate: TOURNAMENT_CONFIG.startDateIso,
      venue: 'QUAD AI Innovation Hub',
    },
    slots,
    fixtures,
    verifiedResults: baseResults,
    standings,
    knockout,
    announcements: [],
    updatedAt: '2026-06-15T12:00:00.000Z',
  };
}

test('buildPlayerRegistrationRows returns all 16 slots sorted by slotNumber', () => {
  const snapshot = createTestSnapshot();
  const rows = buildPlayerRegistrationRows(snapshot);
  assert.equal(rows.length, 16);
  assert.equal(rows[0].slotNumber, 1);
  assert.equal(rows[15].slotNumber, 16);
  assert.equal(rows[0].registrationState, 'Registered');
  assert.equal(rows[15].registrationState, 'Open Slot');
});

test('buildGroupFixturesRows and buildMatchScoreSheets respect group counts and filtering', () => {
  const snapshot = createTestSnapshot();
  const fixtureRows = buildGroupFixturesRows(snapshot);
  assert.equal(fixtureRows.length, 24);

  const allSheets = buildMatchScoreSheets(snapshot, 'ALL');
  assert.equal(allSheets.length, 24);

  const groupASheets = buildMatchScoreSheets(snapshot, 'A');
  assert.equal(groupASheets.length, 6);
  assert.ok(groupASheets.every((s) => s.groupCode === 'A'));
});

test('buildVerifiedTournamentResults excludes unverified entries and includes completed knockout', () => {
  const snapshot = createTestSnapshot({
    completedKnockout: true,
    includeUnverifiedResult: true,
  });
  const results = buildVerifiedTournamentResults(snapshot);
  const groupCount = results.filter((r) => r.stage === 'Group Stage').length;
  const koCount = results.filter((r) => r.stage === 'Knockout').length;

  assert.equal(groupCount, 24);
  assert.equal(koCount, 8);
});

test('buildChampionCertificateData enforces final completion and issues deterministic serial', () => {
  const activeSnapshot = createTestSnapshot({ completedKnockout: false });
  const pendingCert = buildChampionCertificateData(activeSnapshot);
  assert.equal(pendingCert.isEligible, false);
  assert.equal(pendingCert.certificateNumber, null);

  const completedSnapshot = createTestSnapshot({ completedKnockout: true });
  const readyCert = buildChampionCertificateData(completedSnapshot);
  assert.equal(readyCert.isEligible, true);
  assert.ok(readyCert.championName);
  assert.match(readyCert.certificateNumber ?? '', /^QAI-2026-S\d{2}-[0-9A-F]{6}$/);

  const secondRead = buildChampionCertificateData(completedSnapshot);
  assert.equal(secondRead.certificateNumber, readyCert.certificateNumber);
});

test('CSV exports escape special characters and mitigate formula injection', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('Smith, John'), '"Smith, John"');

  const snapshot = createTestSnapshot({ completedKnockout: true });
  const playersCsv = buildPlayersCsv(snapshot);
  const fixturesCsv = buildFixturesCsv(snapshot);
  const resultsCsv = buildResultsCsv(snapshot);

  assert.equal(playersCsv.split('\r\n').length, 17); // 1 header + 16 slots
  assert.equal(fixturesCsv.split('\r\n').length, 25); // 1 header + 24 fixtures
  assert.equal(resultsCsv.split('\r\n').length, 33); // 1 header + 24 group + 8 knockout
});

test('all 7 PDF reports and Champion Certificate generate valid PDF documents', () => {
  const snapshot = createTestSnapshot({ completedKnockout: true });

  const docs = [
    createPlayerRegistrationPdf(snapshot),
    createGroupFixturesPdf(snapshot),
    createMatchScoreSheetsPdf(snapshot, 'ALL'),
    createGroupLeaderboardsPdf(snapshot),
    createOverallLeaderboardPdf(snapshot),
    createKnockoutBracketPdf(snapshot),
    createTournamentResultsPdf(snapshot),
    createChampionCertificatePdf(snapshot),
  ];

  for (const doc of docs) {
    assert.ok(doc.getNumberOfPages() >= 1);
    const output = doc.output('datauristring');
    assert.ok(output.startsWith('data:application/pdf;'));
  }

  const incompleteSnapshot = createTestSnapshot({ completedKnockout: false });
  assert.throws(() => createChampionCertificatePdf(incompleteSnapshot));
});
