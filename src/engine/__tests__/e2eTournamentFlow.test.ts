import assert from 'node:assert/strict';
import test from 'node:test';
import { TOURNAMENT_CONFIG } from '../../config/tournamentConfig.ts';
import {
  generateGroupStageFixtures,
  validateGroupStageFixtures,
} from '../fixtureGenerator.ts';
import { buildKnockoutBracket } from '../knockoutEngine.ts';
import { calculateTournamentStandings } from '../scoringEngine.ts';
import type { GroupCode, PlayerDirectorySlot } from '../../types/player.ts';
import type { KnockoutMatchSubmission } from '../../types/knockout.ts';
import type { SubmittedMatchResult } from '../../types/scoring.ts';
import type { PublicTournamentSnapshot } from '../../services/tournamentApi.ts';
import {
  buildChampionCertificateData,
  buildVerifiedTournamentResults,
} from '../../lib/reportExportData.ts';
import {
  createChampionCertificatePdf,
  createGroupFixturesPdf,
  createGroupLeaderboardsPdf,
  createKnockoutBracketPdf,
  createMatchScoreSheetsPdf,
  createOverallLeaderboardPdf,
  createPlayerRegistrationPdf,
  createTournamentResultsPdf,
} from '../../lib/pdfExports.ts';
import {
  buildFixturesCsv,
  buildPlayersCsv,
  buildResultsCsv,
} from '../../lib/csvExports.ts';

function createSixteenTestPlayers(): PlayerDirectorySlot[] {
  const groups: GroupCode[] = ['A', 'B', 'C', 'D'];
  const slots: PlayerDirectorySlot[] = [];

  for (let i = 0; i < 16; i += 1) {
    const slotNumber = i + 1;
    const groupCode = groups[Math.floor(i / 4)];
    const seedNumber = ((i % 4) + 1) as 1 | 2 | 3 | 4;

    slots.push({
      id: `test-player-${slotNumber}`,
      slotNumber,
      studentId: `QAI-TEST-${String(slotNumber).padStart(3, '0')}`,
      name: `Test Player ${slotNumber}`,
      groupCode,
      seedNumber,
      isRegistered: true,
      isDemo: true,
      photoUrl: null,
      qualificationStatus: 'pending',
      points: 0,
      stats: {
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
      },
      recentMatches: [],
    });
  }

  return slots;
}

test('full 16-player end-to-end tournament flow from registration to champion certificate & exports', () => {
  // 1. Registration & Group Assignment (16 test players across Groups A-D)
  const slots = createSixteenTestPlayers();
  assert.equal(slots.length, 16);
  assert.equal(slots.filter((s) => s.isRegistered).length, 16);

  // 2. Fixture Generation & Duplicate Prevention
  const fixtures = generateGroupStageFixtures({
    slots,
    baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
  });
  assert.equal(fixtures.length, 24);

  const duplicateCheckFixtures = generateGroupStageFixtures({
    slots,
    existingFixtures: fixtures,
    baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
  });
  assert.equal(duplicateCheckFixtures.length, 24);
  assert.equal(validateGroupStageFixtures(fixtures, slots).isValid, true);

  // 3. Scoring, Draw Handling & Unverified Isolation
  // In each group, Seed 1 beats everyone, Seed 2 beats 3 & 4, Seed 3 & 4 draw each other.
  // Also include 1 unverified draft and 1 rejected result to verify isolation.
  const groupResults: SubmittedMatchResult[] = fixtures.map((f) => {
    const wSeed = f.whitePlayer.seedNumber;
    const bSeed = f.blackPlayer.seedNumber;
    let outcome: '1-0' | '0-1' | '1/2-1/2' = '1/2-1/2';
    if (wSeed < bSeed && !(wSeed === 3 && bSeed === 4)) {
      outcome = '1-0';
    } else if (bSeed < wSeed && !(bSeed === 3 && wSeed === 4)) {
      outcome = '0-1';
    }
    return {
      fixtureId: f.id,
      outcome,
      verificationStatus: 'verified',
      submittedAt: '2026-06-15T12:00:00.000Z',
      verifiedAt: '2026-06-15T12:05:00.000Z',
    };
  });

  groupResults.push(
    {
      fixtureId: fixtures[0].id,
      outcome: '0-1',
      verificationStatus: 'unverified',
      submittedAt: '2026-06-15T12:10:00.000Z',
    },
    {
      fixtureId: fixtures[1].id,
      outcome: '1/2-1/2',
      verificationStatus: 'rejected',
      submittedAt: '2026-06-15T12:11:00.000Z',
    },
  );

  // 4. Leaderboard, Tie-Breaks & Qualification
  const standings = calculateTournamentStandings({
    slots,
    fixtures,
    results: groupResults,
  });
  assert.equal(standings.verifiedResultsCount, 24);
  assert.equal(standings.unverifiedResultsCount, 1);
  assert.equal(standings.rejectedResultsCount, 1);
  assert.equal(standings.overallLeaderboard.length, 16);

  for (const groupCode of ['A', 'B', 'C', 'D'] as GroupCode[]) {
    const lb = standings.groupLeaderboards[groupCode];
    assert.equal(lb.rows.length, 4);
    assert.equal(lb.rows[0].points, 3); // Seed 1
    assert.equal(lb.rows[0].qualificationStatus, 'qualified');
    assert.equal(lb.rows[1].points, 2); // Seed 2
    assert.equal(lb.rows[1].qualificationStatus, 'qualified');
    assert.equal(lb.rows[2].points, 0.5); // Seed 3/4 draw
    assert.equal(lb.rows[2].qualificationStatus, 'eliminated');
  }

  // 5. Quarter-Finals (with a draw requiring playoff on QF1)
  const qfDrawOnly: KnockoutMatchSubmission[] = [
    {
      matchId: 'QF1',
      outcome: '1/2-1/2',
      verificationStatus: 'verified',
      verifiedAt: '2026-06-16T10:00:00.000Z',
    },
  ];
  const bracketDuringPlayoff = buildKnockoutBracket(standings, qfDrawOnly);
  assert.equal(bracketDuringPlayoff.isQualificationReady, true);
  assert.equal(bracketDuringPlayoff.matches.QF1.status, 'playoff_required');
  assert.equal(bracketDuringPlayoff.matches.SF1.whitePlayer, null);

  // 6. Complete QF (with QF1 playoff resolved), SF, 3rd Place & Final
  const fullKnockoutSubmissions: KnockoutMatchSubmission[] = [
    {
      matchId: 'QF1',
      outcome: '1/2-1/2',
      verificationStatus: 'verified',
      verifiedAt: '2026-06-16T10:00:00.000Z',
      playoff: {
        format: 'armageddon',
        outcome: '1-0',
      },
    },
    { matchId: 'QF2', outcome: '1-0', verificationStatus: 'verified' },
    { matchId: 'QF3', outcome: '1-0', verificationStatus: 'verified' },
    { matchId: 'QF4', outcome: '1-0', verificationStatus: 'verified' },
    { matchId: 'SF1', outcome: '1-0', verificationStatus: 'verified' },
    { matchId: 'SF2', outcome: '0-1', verificationStatus: 'verified' },
    { matchId: '3RD', outcome: '1-0', verificationStatus: 'verified' },
    { matchId: 'FINAL', outcome: '1-0', verificationStatus: 'verified' },
  ];

  const finalBracket = buildKnockoutBracket(standings, fullKnockoutSubmissions);
  assert.equal(finalBracket.validationIssues.length, 0);
  assert.equal(finalBracket.matches.FINAL.status, 'completed');
  assert.ok(finalBracket.champion);
  assert.ok(finalBracket.runnerUp);
  assert.ok(finalBracket.thirdPlace);
  assert.equal(finalBracket.champion?.displayName, 'Test Player 1'); // A1

  // 7. PDF & CSV Exports + Champion Certificate
  const snapshot: PublicTournamentSnapshot = {
    tournament: {
      id: 'e2e-test-tourney',
      slug: 'quad-ai-e2e-2026',
      title: 'QUAD AI Chess Championship 2026',
      tagline: 'THINK. PLAY. WIN.',
      season: '2026',
      status: 'completed',
      startDate: TOURNAMENT_CONFIG.startDateIso,
      venue: 'QUAD AI Arena',
    },
    slots,
    fixtures,
    verifiedResults: groupResults.filter((r) => r.verificationStatus === 'verified'),
    standings,
    knockout: finalBracket,
    announcements: [],
    updatedAt: '2026-06-16T18:00:00.000Z',
  };

  const cert = buildChampionCertificateData(snapshot);
  assert.equal(cert.isEligible, true);
  assert.equal(cert.championName, 'Test Player 1');
  assert.match(cert.certificateNumber ?? '', /^QAI-2026-S01-[0-9A-F]{6}$/);

  const verifiedRows = buildVerifiedTournamentResults(snapshot);
  assert.equal(verifiedRows.length, 32); // 24 group + 8 knockout

  assert.equal(buildPlayersCsv(snapshot).split('\r\n').length, 17);
  assert.equal(buildFixturesCsv(snapshot).split('\r\n').length, 25);
  assert.equal(buildResultsCsv(snapshot).split('\r\n').length, 33);

  const pdfs = [
    createPlayerRegistrationPdf(snapshot),
    createGroupFixturesPdf(snapshot),
    createMatchScoreSheetsPdf(snapshot, 'ALL'),
    createGroupLeaderboardsPdf(snapshot),
    createOverallLeaderboardPdf(snapshot),
    createKnockoutBracketPdf(snapshot),
    createTournamentResultsPdf(snapshot),
    createChampionCertificatePdf(snapshot),
  ];
  for (const pdf of pdfs) {
    assert.ok(pdf.getNumberOfPages() >= 1);
  }
});
