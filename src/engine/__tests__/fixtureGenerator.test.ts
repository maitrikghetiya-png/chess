import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_SIXTEEN_SLOTS, EMPTY_SIXTEEN_SLOTS } from '../../data/demoPlayers.ts';
import {
  generateGroupStageFixtures,
  validateGroupStageFixtures,
} from '../fixtureGenerator.ts';

function seedPairKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

test('generates all 24 group-stage matches across 4 groups of 4 players', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  assert.equal(fixtures.length, 24);

  const validation = validateGroupStageFixtures(fixtures, DEMO_SIXTEEN_SLOTS);
  assert.equal(validation.isValid, true, validation.errors.join('; '));
  assert.equal(validation.uniqueFixtureIds, 24);
});

test('assigns unique IDs, valid group/round, unique board per round, time, and status', () => {
  const fixtures = generateGroupStageFixtures({
    slots: DEMO_SIXTEEN_SLOTS,
    baseStartDateIso: '2026-09-12T09:00:00Z',
  });

  const ids = new Set(fixtures.map((f) => f.id));
  assert.equal(ids.size, 24);

  for (const round of [1, 2, 3] as const) {
    const roundMatches = fixtures.filter((f) => f.round === round);
    assert.equal(roundMatches.length, 8);

    const boards = new Set(roundMatches.map((f) => f.boardNumber));
    assert.equal(boards.size, 8);
  }

  for (const fixture of fixtures) {
    assert.ok(['A', 'B', 'C', 'D'].includes(fixture.groupCode));
    assert.ok([1, 2, 3].includes(fixture.round));
    assert.ok(fixture.boardNumber >= 1 && fixture.boardNumber <= 8);
    assert.ok(fixture.scheduledAt !== null);
    assert.equal(fixture.status, 'scheduled');
    assert.ok(fixture.whitePlayer.displayName.length > 0);
    assert.ok(fixture.blackPlayer.displayName.length > 0);
  }
});

test('follows exact round-robin pairing pattern in every group with no duplicate opponents', () => {
  const fixtures = generateGroupStageFixtures({ slots: EMPTY_SIXTEEN_SLOTS });

  for (const groupCode of ['A', 'B', 'C', 'D'] as const) {
    const groupFixtures = fixtures.filter((f) => f.groupCode === groupCode);
    assert.equal(groupFixtures.length, 6);

    const r1Pairs = groupFixtures
      .filter((f) => f.round === 1)
      .map((f) => seedPairKey(f.whitePlayer.seedNumber, f.blackPlayer.seedNumber))
      .sort();
    assert.deepEqual(r1Pairs, ['1-2', '3-4']);

    const r2Pairs = groupFixtures
      .filter((f) => f.round === 2)
      .map((f) => seedPairKey(f.whitePlayer.seedNumber, f.blackPlayer.seedNumber))
      .sort();
    assert.deepEqual(r2Pairs, ['1-3', '2-4']);

    const r3Pairs = groupFixtures
      .filter((f) => f.round === 3)
      .map((f) => seedPairKey(f.whitePlayer.seedNumber, f.blackPlayer.seedNumber))
      .sort();
    assert.deepEqual(r3Pairs, ['1-4', '2-3']);
  }
});

test('every player plays exactly 3 matches with balanced White/Black games', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });

  for (const slot of DEMO_SIXTEEN_SLOTS) {
    const whiteGames = fixtures.filter(
      (f) => f.whitePlayer.slotNumber === slot.slotNumber,
    ).length;
    const blackGames = fixtures.filter(
      (f) => f.blackPlayer.slotNumber === slot.slotNumber,
    ).length;

    assert.equal(whiteGames + blackGames, 3);
    assert.ok(whiteGames >= 1 && whiteGames <= 2);
    assert.ok(blackGames >= 1 && blackGames <= 2);
  }
});

test('does not generate duplicate matches when called repeatedly with existingFixtures', () => {
  const firstRun = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  firstRun[0] = { ...firstRun[0], status: 'in_progress' };

  const secondRun = generateGroupStageFixtures({
    slots: DEMO_SIXTEEN_SLOTS,
    existingFixtures: firstRun,
  });

  const thirdRun = generateGroupStageFixtures({
    slots: DEMO_SIXTEEN_SLOTS,
    existingFixtures: secondRun,
  });

  assert.equal(secondRun.length, 24);
  assert.equal(thirdRun.length, 24);
  assert.equal(thirdRun[0].status, 'in_progress');

  const validation = validateGroupStageFixtures(thirdRun, DEMO_SIXTEEN_SLOTS);
  assert.equal(validation.isValid, true);
});

test('validation detects duplicate opponents or missing matches', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  const corrupted = [...fixtures.slice(0, 23), fixtures[0]];

  const validation = validateGroupStageFixtures(corrupted, DEMO_SIXTEEN_SLOTS);
  assert.equal(validation.isValid, false);
  assert.ok(validation.errors.length > 0);
});
