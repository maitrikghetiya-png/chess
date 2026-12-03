import type {
  GroupCode,
  PlayerDirectorySlot,
  PlayerProfile,
} from '../types/player';

export const TOTAL_TOURNAMENT_SLOTS = 16;

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];

/**
 * Clearly labelled UI-testing demo dataset.
 * Contains zero real student contact details (no emails, no phone numbers).
 * Slots 11–16 are intentionally left unregistered to demonstrate open-slot empty states.
 */
export const DEMO_REGISTERED_PLAYERS: PlayerProfile[] = [
  {
    id: 'demo-player-01',
    slotNumber: 1,
    isRegistered: true,
    isDemo: true,
    name: 'Aarav Mehta (Demo)',
    studentId: 'QAI-2026-001',
    photoUrl: '/src/assets/images/player_portrait_one_1796270690250.jpg',
    groupCode: 'A',
    seedNumber: 1,
    stats: { played: 3, wins: 2, draws: 1, losses: 0 },
    points: 2.5,
    qualificationStatus: 'qualified',
    recentMatches: [
      {
        id: 'm-a1',
        round: 'Group A · Round 1',
        opponentName: 'Slot #2 Opponent (Demo)',
        color: 'White',
        result: 'Win',
        scoreNotation: '1-0',
      },
      {
        id: 'm-a2',
        round: 'Group A · Round 2',
        opponentName: 'Slot #3 Opponent (Demo)',
        color: 'Black',
        result: 'Draw',
        scoreNotation: '1/2-1/2',
      },
      {
        id: 'm-a3',
        round: 'Group A · Round 3',
        opponentName: 'Slot #4 Opponent (Demo)',
        color: 'White',
        result: 'Win',
        scoreNotation: '1-0',
      },
    ],
  },
  {
    id: 'demo-player-02',
    slotNumber: 2,
    isRegistered: true,
    isDemo: true,
    name: 'Linnea Chen (Demo)',
    studentId: 'QAI-2026-002',
    photoUrl: '/src/assets/images/player_portrait_two_1796270692014.jpg',
    groupCode: 'A',
    seedNumber: 2,
    stats: { played: 3, wins: 2, draws: 0, losses: 1 },
    points: 2.0,
    qualificationStatus: 'qualified',
    recentMatches: [],
  },
  {
    id: 'demo-player-03',
    slotNumber: 3,
    isRegistered: true,
    isDemo: true,
    name: 'Marcus Okafor (Demo)',
    studentId: 'QAI-2026-003',
    photoUrl: '/src/assets/images/player_portrait_three_1796270690756.jpg',
    groupCode: 'A',
    seedNumber: 3,
    stats: { played: 3, wins: 0, draws: 1, losses: 2 },
    points: 0.5,
    qualificationStatus: 'eliminated',
    recentMatches: [],
  },
  {
    id: 'demo-player-04',
    slotNumber: 5,
    isRegistered: true,
    isDemo: true,
    name: 'Clara Lindqvist (Demo)',
    studentId: 'QAI-2026-005',
    photoUrl: '/src/assets/images/player_portrait_four_1796270692263.jpg',
    groupCode: 'B',
    seedNumber: 1,
    stats: { played: 2, wins: 2, draws: 0, losses: 0 },
    points: 2.0,
    qualificationStatus: 'qualified',
    recentMatches: [],
  },
  {
    id: 'demo-player-05',
    slotNumber: 6,
    isRegistered: true,
    isDemo: true,
    name: 'Daniel Park (Demo)',
    studentId: 'QAI-2026-006',
    photoUrl: null,
    groupCode: 'B',
    seedNumber: 2,
    stats: { played: 2, wins: 1, draws: 1, losses: 0 },
    points: 1.5,
    qualificationStatus: 'in_contention',
    recentMatches: [],
  },
  {
    id: 'demo-player-06',
    slotNumber: 7,
    isRegistered: true,
    isDemo: true,
    name: 'Nadia Al-Mansoor (Demo)',
    studentId: 'QAI-2026-007',
    photoUrl: null,
    groupCode: 'B',
    seedNumber: 3,
    stats: { played: 2, wins: 0, draws: 1, losses: 1 },
    points: 0.5,
    qualificationStatus: 'in_contention',
    recentMatches: [],
  },
  {
    id: 'demo-player-07',
    slotNumber: 9,
    isRegistered: true,
    isDemo: true,
    name: 'Ethan Brooks (Demo)',
    studentId: 'QAI-2026-009',
    photoUrl: null,
    groupCode: 'C',
    seedNumber: 1,
    stats: { played: 1, wins: 1, draws: 0, losses: 0 },
    points: 1.0,
    qualificationStatus: 'in_contention',
    recentMatches: [],
  },
  {
    id: 'demo-player-08',
    slotNumber: 10,
    isRegistered: true,
    isDemo: true,
    name: 'Sofia Alvarez (Demo)',
    studentId: 'QAI-2026-010',
    photoUrl: null,
    groupCode: 'C',
    seedNumber: 2,
    stats: { played: 1, wins: 0, draws: 0, losses: 1 },
    points: 0.0,
    qualificationStatus: 'in_contention',
    recentMatches: [],
  },
  {
    id: 'demo-player-09',
    slotNumber: 13,
    isRegistered: true,
    isDemo: true,
    name: 'Kenji Takahashi (Demo)',
    studentId: 'QAI-2026-013',
    photoUrl: null,
    groupCode: 'D',
    seedNumber: 1,
    stats: { played: 0, wins: 0, draws: 0, losses: 0 },
    points: 0.0,
    qualificationStatus: 'pending',
    recentMatches: [],
  },
  {
    id: 'demo-player-10',
    slotNumber: 14,
    isRegistered: true,
    isDemo: true,
    name: 'Hannah Vogel (Demo)',
    studentId: 'QAI-2026-014',
    photoUrl: null,
    groupCode: 'D',
    seedNumber: 2,
    stats: { played: 0, wins: 0, draws: 0, losses: 0 },
    points: 0.0,
    qualificationStatus: 'pending',
    recentMatches: [],
  },
];

/**
 * Builds an exact 16-slot tournament array (4 slots per group A-D),
 * filling unallocated slots with typed UnregisteredPlayerSlot objects.
 */
export function buildSixteenPlayerSlots(
  registeredPlayers: PlayerProfile[],
): PlayerDirectorySlot[] {
  const bySlot = new Map<number, PlayerProfile>();
  for (const player of registeredPlayers) {
    bySlot.set(player.slotNumber, player);
  }

  const slots: PlayerDirectorySlot[] = [];
  for (let slotNumber = 1; slotNumber <= TOTAL_TOURNAMENT_SLOTS; slotNumber += 1) {
    const existing = bySlot.get(slotNumber);
    if (existing) {
      slots.push(existing);
      continue;
    }

    const groupIndex = Math.floor((slotNumber - 1) / 4);
    const seedNumber = ((slotNumber - 1) % 4) + 1;
    slots.push({
      id: `unregistered-slot-${String(slotNumber).padStart(2, '0')}`,
      slotNumber,
      isRegistered: false,
      groupCode: GROUP_CODES[groupIndex],
      seedNumber,
    });
  }

  return slots;
}

export const DEMO_SIXTEEN_SLOTS: PlayerDirectorySlot[] =
  buildSixteenPlayerSlots(DEMO_REGISTERED_PLAYERS);

export const EMPTY_SIXTEEN_SLOTS: PlayerDirectorySlot[] =
  buildSixteenPlayerSlots([]);

export function findDemoPlayerById(playerId: string | undefined): PlayerProfile | null {
  if (!playerId) return null;
  return DEMO_REGISTERED_PLAYERS.find((player) => player.id === playerId) ?? null;
}
