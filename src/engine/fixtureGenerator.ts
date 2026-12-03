import type {
  FixtureParticipant,
  FixtureRound,
  FixtureValidationResult,
  GroupFixture,
} from '../types/fixture';
import type { GroupCode, PlayerDirectorySlot } from '../types/player';

const GROUP_ORDER: GroupCode[] = ['A', 'B', 'C', 'D'];

interface RoundPairingTemplate {
  round: FixtureRound;
  pairings: readonly [
    readonly [whiteSeed: 1 | 2 | 3 | 4, blackSeed: 1 | 2 | 3 | 4],
    readonly [whiteSeed: 1 | 2 | 3 | 4, blackSeed: 1 | 2 | 3 | 4],
  ];
}

/**
 * Exact 4-player round-robin fixture pattern:
 * Round 1: Player 1 vs Player 2, Player 3 vs Player 4
 * Round 2: Player 1 vs Player 3, Player 2 vs Player 4
 * Round 3: Player 1 vs Player 4, Player 2 vs Player 3
 *
 * Colors alternate across rounds so every player receives balanced White/Black games.
 */
const ROUND_ROBIN_PATTERN: readonly RoundPairingTemplate[] = [
  {
    round: 1,
    pairings: [
      [1, 2],
      [3, 4],
    ],
  },
  {
    round: 2,
    pairings: [
      [3, 1],
      [2, 4],
    ],
  },
  {
    round: 3,
    pairings: [
      [4, 1],
      [2, 3],
    ],
  },
];

export interface GenerateFixturesOptions {
  slots: PlayerDirectorySlot[];
  existingFixtures?: GroupFixture[];
  baseStartDateIso?: string | null;
  roundIntervalHours?: number;
}

function toParticipant(slot: PlayerDirectorySlot): FixtureParticipant {
  if (slot.isRegistered) {
    return {
      slotNumber: slot.slotNumber,
      seedNumber: slot.seedNumber,
      groupCode: slot.groupCode,
      playerId: slot.id,
      studentId: slot.studentId,
      displayName: slot.name,
      photoUrl: slot.photoUrl,
      isRegistered: true,
      isDemo: slot.isDemo,
    };
  }

  return {
    slotNumber: slot.slotNumber,
    seedNumber: slot.seedNumber,
    groupCode: slot.groupCode,
    playerId: null,
    studentId: null,
    displayName: `Group ${slot.groupCode} · Seed ${slot.seedNumber} (Open Slot)`,
    photoUrl: null,
    isRegistered: false,
    isDemo: false,
  };
}

export function buildFixtureId(
  groupCode: GroupCode,
  round: FixtureRound,
  matchNumberInRound: 1 | 2,
): string {
  return `FIX-${groupCode}-R${round}-M${matchNumberInRound}`;
}

function computeRoundSchedule(
  baseStartDateIso: string | null | undefined,
  round: FixtureRound,
  roundIntervalHours: number,
): { scheduledAt: string | null; scheduledTimeLabel: string } {
  if (!baseStartDateIso) {
    return {
      scheduledAt: null,
      scheduledTimeLabel: 'To be scheduled',
    };
  }

  const baseMs = Date.parse(baseStartDateIso);
  if (Number.isNaN(baseMs)) {
    return {
      scheduledAt: null,
      scheduledTimeLabel: 'To be scheduled',
    };
  }

  const roundDate = new Date(
    baseMs + (round - 1) * roundIntervalHours * 60 * 60 * 1000,
  );
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(roundDate);

  return {
    scheduledAt: roundDate.toISOString(),
    scheduledTimeLabel: formatted,
  };
}

function getNormalizedPairKey(
  groupCode: GroupCode,
  slotA: number,
  slotB: number,
): string {
  const [low, high] = slotA < slotB ? [slotA, slotB] : [slotB, slotA];
  return `${groupCode}:${low}-${high}`;
}

/**
 * Generates all 24 group-stage fixtures (4 groups × 6 matches) deterministically.
 * Idempotent: passing existingFixtures prevents duplicate matches when called repeatedly.
 */
export function generateGroupStageFixtures({
  slots,
  existingFixtures = [],
  baseStartDateIso = null,
  roundIntervalHours = 2,
}: GenerateFixturesOptions): GroupFixture[] {
  if (slots.length !== 16) {
    throw new Error(`Expected exactly 16 player slots, received ${slots.length}.`);
  }

  const slotsByGroup = new Map<GroupCode, Map<number, PlayerDirectorySlot>>();
  for (const groupCode of GROUP_ORDER) {
    slotsByGroup.set(groupCode, new Map());
  }

  for (const slot of slots) {
    const groupMap = slotsByGroup.get(slot.groupCode);
    if (!groupMap) {
      throw new Error(`Invalid group code: ${slot.groupCode}`);
    }
    if (groupMap.has(slot.seedNumber)) {
      throw new Error(
        `Duplicate seed ${slot.seedNumber} in Group ${slot.groupCode}.`,
      );
    }
    groupMap.set(slot.seedNumber, slot);
  }

  for (const groupCode of GROUP_ORDER) {
    const groupMap = slotsByGroup.get(groupCode)!;
    if (groupMap.size !== 4) {
      throw new Error(
        `Group ${groupCode} must have exactly 4 players, received ${groupMap.size}.`,
      );
    }
    for (let seed = 1; seed <= 4; seed += 1) {
      if (!groupMap.has(seed)) {
        throw new Error(`Missing seed ${seed} in Group ${groupCode}.`);
      }
    }
  }

  // Index existing fixtures to guarantee idempotency across repeated invocations
  const existingById = new Map<string, GroupFixture>();
  const existingPairKeys = new Set<string>();

  for (const fixture of existingFixtures) {
    const pairKey = getNormalizedPairKey(
      fixture.groupCode,
      fixture.whitePlayer.slotNumber,
      fixture.blackPlayer.slotNumber,
    );
    if (!existingById.has(fixture.id) && !existingPairKeys.has(pairKey)) {
      existingById.set(fixture.id, fixture);
      existingPairKeys.add(pairKey);
    }
  }

  const generatedFixtures: GroupFixture[] = [];

  for (const template of ROUND_ROBIN_PATTERN) {
    const { scheduledAt, scheduledTimeLabel } = computeRoundSchedule(
      baseStartDateIso,
      template.round,
      roundIntervalHours,
    );

    GROUP_ORDER.forEach((groupCode, groupIndex) => {
      const groupMap = slotsByGroup.get(groupCode)!;

      template.pairings.forEach(([whiteSeed, blackSeed], pairingIdx) => {
        const matchNumberInRound = (pairingIdx + 1) as 1 | 2;
        const fixtureId = buildFixtureId(
          groupCode,
          template.round,
          matchNumberInRound,
        );

        const whiteSlot = groupMap.get(whiteSeed)!;
        const blackSlot = groupMap.get(blackSeed)!;
        const pairKey = getNormalizedPairKey(
          groupCode,
          whiteSlot.slotNumber,
          blackSlot.slotNumber,
        );

        const existingMatch = existingById.get(fixtureId);
        if (existingMatch) {
          generatedFixtures.push(existingMatch);
          return;
        }

        if (existingPairKeys.has(pairKey)) {
          const matchingExisting = existingFixtures.find(
            (item) =>
              getNormalizedPairKey(
                item.groupCode,
                item.whitePlayer.slotNumber,
                item.blackPlayer.slotNumber,
              ) === pairKey,
          );
          if (matchingExisting) {
            generatedFixtures.push(matchingExisting);
            return;
          }
        }

        const boardNumber = groupIndex * 2 + matchNumberInRound;

        const fixture: GroupFixture = {
          id: fixtureId,
          groupCode,
          round: template.round,
          matchNumberInRound,
          boardNumber,
          scheduledAt,
          scheduledTimeLabel,
          status: 'scheduled',
          whitePlayer: toParticipant(whiteSlot),
          blackPlayer: toParticipant(blackSlot),
        };

        existingById.set(fixtureId, fixture);
        existingPairKeys.add(pairKey);
        generatedFixtures.push(fixture);
      });
    });
  }

  return generatedFixtures;
}

/**
 * Validates that a group-stage fixture list satisfies all 24-match,
 * unique ID, no-duplicate-opponent, and 3-matches-per-player invariants.
 */
export function validateGroupStageFixtures(
  fixtures: GroupFixture[],
  slots: PlayerDirectorySlot[],
): FixtureValidationResult {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenPairs = new Set<string>();
  const matchesPerPlayer: Record<number, number> = {};

  for (const slot of slots) {
    matchesPerPlayer[slot.slotNumber] = 0;
  }

  if (fixtures.length !== 24) {
    errors.push(`Expected 24 group-stage matches, found ${fixtures.length}.`);
  }

  for (const fixture of fixtures) {
    if (seenIds.has(fixture.id)) {
      errors.push(`Duplicate fixture ID detected: ${fixture.id}.`);
    }
    seenIds.add(fixture.id);

    const whiteSlot = fixture.whitePlayer.slotNumber;
    const blackSlot = fixture.blackPlayer.slotNumber;

    if (whiteSlot === blackSlot) {
      errors.push(`Fixture ${fixture.id} pairs slot ${whiteSlot} against itself.`);
    }

    if (
      fixture.whitePlayer.groupCode !== fixture.groupCode ||
      fixture.blackPlayer.groupCode !== fixture.groupCode
    ) {
      errors.push(
        `Fixture ${fixture.id} contains player outside Group ${fixture.groupCode}.`,
      );
    }

    const pairKey = getNormalizedPairKey(fixture.groupCode, whiteSlot, blackSlot);
    if (seenPairs.has(pairKey)) {
      errors.push(
        `Duplicate opponent pairing in Group ${fixture.groupCode}: slots ${whiteSlot} & ${blackSlot}.`,
      );
    }
    seenPairs.add(pairKey);

    matchesPerPlayer[whiteSlot] = (matchesPerPlayer[whiteSlot] ?? 0) + 1;
    matchesPerPlayer[blackSlot] = (matchesPerPlayer[blackSlot] ?? 0) + 1;
  }

  for (const slot of slots) {
    const count = matchesPerPlayer[slot.slotNumber] ?? 0;
    if (count !== 3) {
      errors.push(
        `Slot #${slot.slotNumber} (${slot.groupCode}) has ${count} matches instead of 3.`,
      );
    }
  }

  return {
    isValid: errors.length === 0,
    totalMatches: fixtures.length,
    uniqueFixtureIds: seenIds.size,
    matchesPerPlayer,
    errors,
  };
}
