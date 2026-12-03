import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_SIXTEEN_SLOTS } from '../../data/demoPlayers.ts';
import { generateGroupStageFixtures } from '../fixtureGenerator.ts';
import {
  calculateTournamentStandings,
  validateMatchResults,
} from '../scoringEngine.ts';
import type { GroupFixture } from '../../types/fixture.ts';
import type { SubmittedMatchResult } from '../../types/scoring.ts';

function buildBaseFixtures(): GroupFixture[] {
  return generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
}

function findGroupMatchOutcomeForPair(
  fixtures: GroupFixture[],
  groupCode: 'A' | 'B' | 'C' | 'D',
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
  assert.ok(fixture, `Expected fixture in Group ${groupCode} for ${winnerSeed} vs ${loserSeed}`);

  return {
    fixtureId: fixture.id,
    outcome: fixture.whitePlayer.seedNumber === winnerSeed ? '1-0' : '0-1',
    verificationStatus: 'verified',
  };
}

function findGroupDrawOutcomeForPair(
  fixtures: GroupFixture[],
  groupCode: 'A' | 'B' | 'C' | 'D',
  seedA: number,
  seedB: number,
): SubmittedMatchResult {
  const fixture = fixtures.find(
    (f) =>
      f.groupCode === groupCode &&
      ((f.whitePlayer.seedNumber === seedA && f.blackPlayer.seedNumber === seedB) ||
        (f.whitePlayer.seedNumber === seedB && f.blackPlayer.seedNumber === seedA)),
  );
  assert.ok(fixture);

  return {
    fixtureId: fixture.id,
    outcome: '1/2-1/2',
    verificationStatus: 'verified',
  };
}

test('calculates wins (1), draws (0.5), losses (0), played, and points accurately', () => {
  const fixtures = buildBaseFixtures();
  const results: SubmittedMatchResult[] = [
    // Group A Round 1: Seed 1 (White) beats Seed 2 (Black)
    { fixtureId: 'FIX-A-R1-M1', outcome: '1-0', verificationStatus: 'verified' },
    // Group A Round 1: Seed 3 (White) draws Seed 4 (Black)
    { fixtureId: 'FIX-A-R1-M2', outcome: '1/2-1/2', verificationStatus: 'verified' },
  ];

  const report = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results,
  });

  const groupA = report.groupLeaderboards.A.rows;
  const seed1 = groupA.find((r) => r.seedNumber === 1)!;
  const seed2 = groupA.find((r) => r.seedNumber === 2)!;
  const seed3 = groupA.find((r) => r.seedNumber === 3)!;
  const seed4 = groupA.find((r) => r.seedNumber === 4)!;

  assert.equal(seed1.played, 1);
  assert.equal(seed1.wins, 1);
  assert.equal(seed1.draws, 0);
  assert.equal(seed1.losses, 0);
  assert.equal(seed1.points, 1.0);
  assert.equal(seed1.rank, 1);

  assert.equal(seed3.played, 1);
  assert.equal(seed3.draws, 1);
  assert.equal(seed3.points, 0.5);

  assert.equal(seed4.played, 1);
  assert.equal(seed4.draws, 1);
  assert.equal(seed4.points, 0.5);

  assert.equal(seed2.played, 1);
  assert.equal(seed2.losses, 1);
  assert.equal(seed2.points, 0.0);
  assert.equal(seed2.rank, 4);
});

test('unverified and rejected results never affect public standings', () => {
  const fixtures = buildBaseFixtures();
  const results: SubmittedMatchResult[] = [
    { fixtureId: 'FIX-A-R1-M1', outcome: '1-0', verificationStatus: 'unverified' },
    { fixtureId: 'FIX-A-R1-M2', outcome: '0-1', verificationStatus: 'rejected' },
  ];

  const report = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results,
  });

  assert.equal(report.verifiedResultsCount, 0);
  assert.equal(report.unverifiedResultsCount, 1);
  assert.equal(report.rejectedResultsCount, 1);

  for (const row of report.overallLeaderboard) {
    assert.equal(row.played, 0);
    assert.equal(row.points, 0);
    assert.equal(row.wins, 0);
    assert.equal(row.draws, 0);
    assert.equal(row.losses, 0);
  }
});

test('validates unknown fixture IDs, invalid outcomes, and duplicate verified results', () => {
  const fixtures = buildBaseFixtures();
  const badResults = [
    { fixtureId: 'FIX-UNKNOWN', outcome: '1-0', verificationStatus: 'verified' },
    {
      fixtureId: 'FIX-A-R1-M1',
      outcome: '2-0' as SubmittedMatchResult['outcome'],
      verificationStatus: 'verified',
    },
    { fixtureId: 'FIX-A-R1-M2', outcome: '1-0', verificationStatus: 'verified' },
    { fixtureId: 'FIX-A-R1-M2', outcome: '0-1', verificationStatus: 'verified' },
  ] satisfies SubmittedMatchResult[];

  const validation = validateMatchResults(badResults, fixtures);
  assert.equal(validation.verifiedResults.length, 1);
  assert.equal(validation.issues.length, 3);
});

test('breaks 2-way tie using Head-to-Head result', () => {
  const fixtures = buildBaseFixtures();

  // Group B full round-robin:
  // Seed 1 beats Seed 2, Seed 3, loses to Seed 4 -> wait: make Seed 1 & Seed 2 both finish on 2.0 pts,
  // with Seed 2 beating Seed 1 directly!
  // Seed 1 beats Seed 3 & Seed 4 (2.0), loses to Seed 2.
  // Seed 2 beats Seed 1 & Seed 4 (2.0), loses to Seed 3.
  // Seed 3 beats Seed 2 (1.0), loses to Seed 1 & Seed 4.
  // Seed 4 beats Seed 3 (1.0), loses to Seed 1 & Seed 2.
  const results: SubmittedMatchResult[] = [
    findGroupMatchOutcomeForPair(fixtures, 'B', 2, 1),
    findGroupMatchOutcomeForPair(fixtures, 'B', 1, 3),
    findGroupMatchOutcomeForPair(fixtures, 'B', 1, 4),
    findGroupMatchOutcomeForPair(fixtures, 'B', 3, 2),
    findGroupMatchOutcomeForPair(fixtures, 'B', 2, 4),
    findGroupMatchOutcomeForPair(fixtures, 'B', 4, 3),
  ];

  const report = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results,
  });

  const groupB = report.groupLeaderboards.B;
  assert.equal(groupB.isGroupComplete, true);
  assert.equal(groupB.playoffRequired, false);

  // Both Seed 2 and Seed 1 have 2.0 pts, but Seed 2 beat Seed 1 head-to-head
  assert.equal(groupB.rows[0].seedNumber, 2);
  assert.equal(groupB.rows[0].points, 2.0);
  assert.equal(groupB.rows[0].rank, 1);
  assert.equal(groupB.rows[0].tieBreakApplied, 'head_to_head');
  assert.equal(groupB.rows[0].qualificationStatus, 'qualified');

  assert.equal(groupB.rows[1].seedNumber, 1);
  assert.equal(groupB.rows[1].points, 2.0);
  assert.equal(groupB.rows[1].rank, 2);
  assert.equal(groupB.rows[1].qualificationStatus, 'qualified');
});

test('breaks cross-group tie on points using Buchholz and Sonneborn-Berger', () => {
  const fixtures = buildBaseFixtures();

  // Group C (partial): Seed 1 beats Seed 2 (Seed 2 has 0.0 pts), Seed 3 draws Seed 4.
  // Group D (partial): Seed 1 beats Seed 2, and Seed 2 beats Seed 4 -> Seed 2 in Group D has 1.0 pt!
  // Compare Group C Seed 1 (1.0 pt, beat a 0.0-pt opponent -> BH 0.0, SB 0.0)
  // vs Group D Seed 1 (1.0 pt, beat a 1.0-pt opponent -> BH 1.0, SB 1.0)!
  const results: SubmittedMatchResult[] = [
    findGroupMatchOutcomeForPair(fixtures, 'C', 1, 2),
    findGroupMatchOutcomeForPair(fixtures, 'D', 1, 2),
    findGroupMatchOutcomeForPair(fixtures, 'D', 2, 4),
  ];

  const report = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results,
  });

  const groupDSeed1 = report.overallLeaderboard.find(
    (r) => r.groupCode === 'D' && r.seedNumber === 1,
  )!;
  const groupCSeed1 = report.overallLeaderboard.find(
    (r) => r.groupCode === 'C' && r.seedNumber === 1,
  )!;

  assert.equal(groupDSeed1.points, 1.0);
  assert.equal(groupCSeed1.points, 1.0);
  assert.equal(groupDSeed1.buchholz, 1.0);
  assert.equal(groupCSeed1.buchholz, 0.0);
  assert.ok(groupDSeed1.rank < groupCSeed1.rank);

  // Now verify Sonneborn-Berger when Points AND Buchholz are equal:
  // Group A (partial):
  // Seed 1 beats Seed 2; Seed 2 draws Seed 3 -> Seed 1 has 1.0 pt (opponent Seed 2 has 0.5 pt -> BH=0.5, SB=0.5)
  // Group B (partial):
  // Seed 1 draws Seed 2, draws Seed 3 -> Seed 1 has 1.0 pt (opponents Seed 2=0.5, Seed 3=0.5 -> BH=1.0)
  // Group A Seed 4 draws Seed 3 (0.5) & beats Seed 2? Let's compare Group A Seed 3 (draws Seed 2=0.5, draws Seed 4=0.5 -> 1.0 pt, BH=1.0, SB=0.5)
  // vs Group C Seed 1 if Group C Seed 2 has 1.0 pt -> BH=1.0, SB=1.0!
  const sbFixtures = buildBaseFixtures();
  const sbResults: SubmittedMatchResult[] = [
    // Group A: Seed 1 (1.0 pt) beat Seed 2 (who has 1.0 pt from beating Seed 4) => BH=1.0, SB=1.0
    findGroupMatchOutcomeForPair(sbFixtures, 'A', 1, 2),
    findGroupMatchOutcomeForPair(sbFixtures, 'A', 2, 4),
    // Group B: Seed 1 (1.0 pt) drew Seed 2 (0.5 pt) and drew Seed 3 (0.5 pt) => BH=1.0, SB=0.5
    findGroupDrawOutcomeForPair(sbFixtures, 'B', 1, 2),
    findGroupDrawOutcomeForPair(sbFixtures, 'B', 1, 3),
  ];

  const sbReport = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures: sbFixtures,
    results: sbResults,
  });

  const aSeed1 = sbReport.overallLeaderboard.find(
    (r) => r.groupCode === 'A' && r.seedNumber === 1,
  )!;
  const bSeed1 = sbReport.overallLeaderboard.find(
    (r) => r.groupCode === 'B' && r.seedNumber === 1,
  )!;

  assert.equal(aSeed1.points, 1.0);
  assert.equal(bSeed1.points, 1.0);
  assert.equal(aSeed1.buchholz, 1.0);
  assert.equal(bSeed1.buchholz, 1.0);
  assert.equal(aSeed1.sonnebornBerger, 1.0);
  assert.equal(bSeed1.sonnebornBerger, 0.5);
  assert.ok(aSeed1.rank < bSeed1.rank);
});

test('flags playoff_required when qualification tie cannot be broken and never selects randomly', () => {
  const fixtures = buildBaseFixtures();

  // Exact 3-way circular tie for 1st/2nd/3rd in Group A (Top 2 qualify -> Playoff required):
  // Seed 1 beats Seed 2, Seed 2 beats Seed 3, Seed 3 beats Seed 1
  // All three beat Seed 4 -> Seeds 1, 2, 3 all finish with 2.0 pts, 1.0 H2H, 4.0 BH, 2.0 SB!
  const results: SubmittedMatchResult[] = [
    findGroupMatchOutcomeForPair(fixtures, 'A', 1, 2),
    findGroupMatchOutcomeForPair(fixtures, 'A', 2, 3),
    findGroupMatchOutcomeForPair(fixtures, 'A', 3, 1),
    findGroupMatchOutcomeForPair(fixtures, 'A', 1, 4),
    findGroupMatchOutcomeForPair(fixtures, 'A', 2, 4),
    findGroupMatchOutcomeForPair(fixtures, 'A', 3, 4),
  ];

  const report1 = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results,
  });
  const report2 = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results,
  });

  // Deterministic across repeated runs (never random)
  assert.deepEqual(report1, report2);

  const groupA = report1.groupLeaderboards.A;
  assert.equal(groupA.isGroupComplete, true);
  assert.equal(groupA.playoffRequired, true);
  assert.deepEqual(groupA.playoffSlots.sort((a, b) => a - b), [1, 2, 3]);
  assert.equal(report1.playoffAlerts.length, 1);

  const topThree = groupA.rows.slice(0, 3);
  for (const row of topThree) {
    assert.equal(row.rank, 1);
    assert.equal(row.isTied, true);
    assert.equal(row.requiresPlayoff, true);
    assert.equal(row.qualificationStatus, 'playoff_required');
  }

  const fourth = groupA.rows[3];
  assert.equal(fourth.seedNumber, 4);
  assert.equal(fourth.rank, 4);
  assert.equal(fourth.qualificationStatus, 'eliminated');
});
