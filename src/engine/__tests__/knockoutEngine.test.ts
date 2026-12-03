import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_SIXTEEN_SLOTS } from '../../data/demoPlayers.ts';
import { generateGroupStageFixtures } from '../fixtureGenerator.ts';
import { buildKnockoutBracket } from '../knockoutEngine.ts';
import { calculateTournamentStandings } from '../scoringEngine.ts';
import type { GroupFixture } from '../../types/fixture.ts';
import type { KnockoutMatchSubmission } from '../../types/knockout.ts';
import type { GroupCode } from '../../types/player.ts';
import type { SubmittedMatchResult } from '../../types/scoring.ts';

function seedWin(
  fixtures: GroupFixture[],
  groupCode: GroupCode,
  winnerSeed: number,
  loserSeed: number,
): SubmittedMatchResult {
  const fixture = fixtures.find(
    (f) =>
      f.groupCode === groupCode &&
      ((f.whitePlayer.seedNumber === winnerSeed &&
        f.blackPlayer.seedNumber === loserSeed) ||
        (f.whitePlayer.seedNumber === loserSeed &&
          f.blackPlayer.seedNumber === winnerSeed)),
  );
  assert.ok(fixture);
  return {
    fixtureId: fixture.id,
    outcome: fixture.whitePlayer.seedNumber === winnerSeed ? '1-0' : '0-1',
    verificationStatus: 'verified',
  };
}

/**
 * Produces clean 1st=Seed1 (3.0), 2nd=Seed2 (2.0), 3rd=Seed3 (1.0), 4th=Seed4 (0.0)
 * in every completed group.
 */
function buildCleanGroupResults(
  fixtures: GroupFixture[],
  groups: GroupCode[] = ['A', 'B', 'C', 'D'],
): SubmittedMatchResult[] {
  const results: SubmittedMatchResult[] = [];
  for (const g of groups) {
    results.push(
      seedWin(fixtures, g, 1, 2),
      seedWin(fixtures, g, 1, 3),
      seedWin(fixtures, g, 1, 4),
      seedWin(fixtures, g, 2, 3),
      seedWin(fixtures, g, 2, 4),
      seedWin(fixtures, g, 3, 4),
    );
  }
  return results;
}

test('does not populate knockout bracket until all 4 groups are verified and resolved', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  // Only Groups A, B, C completed; Group D incomplete
  const partialGroupResults = buildCleanGroupResults(fixtures, ['A', 'B', 'C']);
  const standings = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results: partialGroupResults,
  });

  const bracket = buildKnockoutBracket(standings, [
    // Attempt invalid early QF1 submission
    { matchId: 'QF1', outcome: '1-0', verificationStatus: 'verified' },
  ]);

  assert.equal(bracket.isQualificationReady, false);
  assert.equal(bracket.qualifiers.length, 0);
  assert.equal(bracket.matches.QF1.status, 'awaiting_participants');
  assert.equal(bracket.matches.QF1.winner, null);
  assert.equal(bracket.validationIssues.length, 1);
});

test('populates exact QF pairings (A1 vs B2, B1 vs A2, C1 vs D2, D1 vs C2) once all groups verify', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  const standings = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results: buildCleanGroupResults(fixtures),
  });

  const bracket = buildKnockoutBracket(standings);
  assert.equal(bracket.isQualificationReady, true);
  assert.equal(bracket.qualifiers.length, 8);

  const uniqueSlots = new Set(bracket.qualifiers.map((q) => q.slotNumber));
  assert.equal(uniqueSlots.size, 8);

  assert.equal(bracket.matches.QF1.whitePlayer?.seedLabel, 'A1');
  assert.equal(bracket.matches.QF1.blackPlayer?.seedLabel, 'B2');

  assert.equal(bracket.matches.QF2.whitePlayer?.seedLabel, 'B1');
  assert.equal(bracket.matches.QF2.blackPlayer?.seedLabel, 'A2');

  assert.equal(bracket.matches.QF3.whitePlayer?.seedLabel, 'C1');
  assert.equal(bracket.matches.QF3.blackPlayer?.seedLabel, 'D2');

  assert.equal(bracket.matches.QF4.whitePlayer?.seedLabel, 'D1');
  assert.equal(bracket.matches.QF4.blackPlayer?.seedLabel, 'C2');

  assert.equal(bracket.matches.SF1.status, 'awaiting_participants');
});

test('progresses winners and losers cleanly through SF, Third-Place, Final, and Champion', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  const standings = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results: buildCleanGroupResults(fixtures),
  });

  const knockoutSubmissions: KnockoutMatchSubmission[] = [
    { matchId: 'QF1', outcome: '1-0', verificationStatus: 'verified' }, // A1 beats B2
    { matchId: 'QF2', outcome: '0-1', verificationStatus: 'verified' }, // A2 beats B1
    { matchId: 'QF3', outcome: '1-0', verificationStatus: 'verified' }, // C1 beats D2
    { matchId: 'QF4', outcome: '1-0', verificationStatus: 'verified' }, // D1 beats C2
    { matchId: 'SF1', outcome: '1-0', verificationStatus: 'verified' }, // A1 beats C1
    { matchId: 'SF2', outcome: '0-1', verificationStatus: 'verified' }, // D1 beats A2
    { matchId: '3RD', outcome: '1-0', verificationStatus: 'verified' }, // C1 beats A2
    { matchId: 'FINAL', outcome: '1-0', verificationStatus: 'verified' }, // A1 beats D1
  ];

  const bracket = buildKnockoutBracket(standings, knockoutSubmissions);

  assert.equal(bracket.validationIssues.length, 0);
  assert.equal(bracket.matches.SF1.whitePlayer?.seedLabel, 'A1');
  assert.equal(bracket.matches.SF1.blackPlayer?.seedLabel, 'C1');
  assert.equal(bracket.matches.SF2.whitePlayer?.seedLabel, 'A2');
  assert.equal(bracket.matches.SF2.blackPlayer?.seedLabel, 'D1');

  assert.equal(bracket.matches['3RD'].whitePlayer?.seedLabel, 'C1');
  assert.equal(bracket.matches['3RD'].blackPlayer?.seedLabel, 'A2');

  assert.equal(bracket.matches.FINAL.whitePlayer?.seedLabel, 'A1');
  assert.equal(bracket.matches.FINAL.blackPlayer?.seedLabel, 'D1');

  assert.equal(bracket.champion?.seedLabel, 'A1');
  assert.equal(bracket.runnerUp?.seedLabel, 'D1');
  assert.equal(bracket.thirdPlace?.seedLabel, 'C1');
});

test('drawn knockout match requires a configured playoff and blocks advancement until resolved', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  const standings = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results: buildCleanGroupResults(fixtures),
  });

  // QF1 drawn without playoff config -> must require playoff and block SF1
  const pendingPlayoffBracket = buildKnockoutBracket(standings, [
    { matchId: 'QF1', outcome: '1/2-1/2', verificationStatus: 'verified' },
    { matchId: 'QF3', outcome: '1-0', verificationStatus: 'verified' },
  ]);

  assert.equal(pendingPlayoffBracket.matches.QF1.status, 'playoff_required');
  assert.equal(pendingPlayoffBracket.matches.QF1.requiresPlayoff, true);
  assert.equal(pendingPlayoffBracket.matches.QF1.winner, null);
  assert.deepEqual(pendingPlayoffBracket.playoffRequiredMatches, ['QF1']);
  assert.equal(pendingPlayoffBracket.matches.SF1.whitePlayer, null);
  assert.equal(pendingPlayoffBracket.matches.SF1.status, 'awaiting_participants');

  // Now resolve QF1 draw with configured rapid playoff (Black B2 wins)
  const resolvedPlayoffBracket = buildKnockoutBracket(standings, [
    {
      matchId: 'QF1',
      outcome: '1/2-1/2',
      verificationStatus: 'verified',
      playoff: { format: 'Rapid 5+3', outcome: '0-1' },
    },
    { matchId: 'QF3', outcome: '1-0', verificationStatus: 'verified' },
  ]);

  assert.equal(resolvedPlayoffBracket.matches.QF1.status, 'completed');
  assert.equal(resolvedPlayoffBracket.matches.QF1.requiresPlayoff, false);
  assert.equal(resolvedPlayoffBracket.matches.QF1.winner?.seedLabel, 'B2');
  assert.equal(resolvedPlayoffBracket.matches.SF1.whitePlayer?.seedLabel, 'B2');
  assert.equal(resolvedPlayoffBracket.matches.SF1.blackPlayer?.seedLabel, 'C1');
  assert.equal(resolvedPlayoffBracket.matches.SF1.status, 'scheduled');
});

test('prevents invalid advancement, duplicate verified submissions, and ignores unverified results', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  const standings = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results: buildCleanGroupResults(fixtures),
  });

  const bracket = buildKnockoutBracket(standings, [
    { matchId: 'QF1', outcome: '1-0', verificationStatus: 'verified' },
    // Duplicate QF1 verified submission
    { matchId: 'QF1', outcome: '0-1', verificationStatus: 'verified' },
    // Unverified QF3 result must not advance
    { matchId: 'QF3', outcome: '1-0', verificationStatus: 'unverified' },
    // Invalid early SF1 result while QF3 has no verified winner
    { matchId: 'SF1', outcome: '1-0', verificationStatus: 'verified' },
  ]);

  assert.equal(bracket.matches.QF1.winner?.seedLabel, 'A1');
  assert.equal(bracket.matches.QF3.winner, null);
  assert.equal(bracket.matches.SF1.winner, null);
  assert.equal(bracket.matches.SF1.status, 'awaiting_participants');
  assert.equal(bracket.ignoredUnverifiedCount, 1);
  assert.equal(bracket.validationIssues.length, 2);
});
