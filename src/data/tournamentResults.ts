import type { KnockoutMatchSubmission } from '../types/knockout';
import type { GroupCode } from '../types/player';
import type { SubmittedMatchResult } from '../types/scoring';

/**
 * Official tournament match results.
 * Remains empty until verified results are recorded by tournament arbiters.
 */
export const OFFICIAL_SUBMITTED_RESULTS: SubmittedMatchResult[] = [];

/**
 * Official knockout bracket submissions.
 * Remains empty until verified knockout results are recorded by tournament arbiters.
 */
export const OFFICIAL_KNOCKOUT_SUBMISSIONS: KnockoutMatchSubmission[] = [];

/**
 * Clearly labelled UI/scoring-engine simulation dataset demonstrating:
 * - Group A: Clear points separation + Head-to-Head tie-break
 * - Group B: Unverified match result strictly excluded from public standings
 * - Group C: 3-way circular tie for Top 2 triggering Playoff Required (never random)
 */
export const SIMULATION_SCORING_RESULTS: SubmittedMatchResult[] = [
  // Group A (complete 6 matches, H2H tiebreak between Seed 1 and Seed 2 on 2.0 pts)
  { fixtureId: 'FIX-A-R1-M1', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-A-R1-M2', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-A-R2-M1', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-A-R2-M2', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-A-R3-M1', outcome: '0-1', verificationStatus: 'verified' },
  { fixtureId: 'FIX-A-R3-M2', outcome: '0-1', verificationStatus: 'verified' },

  // Group B (2 verified + 1 unverified result that MUST NOT affect standings)
  { fixtureId: 'FIX-B-R1-M1', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-B-R1-M2', outcome: '1/2-1/2', verificationStatus: 'verified' },
  { fixtureId: 'FIX-B-R2-M1', outcome: '0-1', verificationStatus: 'unverified' },

  // Group C (complete 6 matches: Seed 1, 2, 3 circular tie at 2.0 pts -> Playoff Required)
  { fixtureId: 'FIX-C-R1-M1', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-C-R1-M2', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-C-R2-M1', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-C-R2-M2', outcome: '1-0', verificationStatus: 'verified' },
  { fixtureId: 'FIX-C-R3-M1', outcome: '0-1', verificationStatus: 'verified' },
  { fixtureId: 'FIX-C-R3-M2', outcome: '1-0', verificationStatus: 'verified' },
];

const SIM_GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];

/**
 * Dev-only simulation of 24 verified group-stage matches producing clean
 * 1st (Seed 1, 3.0) and 2nd (Seed 2, 2.0) qualifiers across Groups A through D.
 */
export const SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS: SubmittedMatchResult[] =
  SIM_GROUP_CODES.flatMap((group) => [
    { fixtureId: `FIX-${group}-R1-M1`, outcome: '1-0', verificationStatus: 'verified' },
    { fixtureId: `FIX-${group}-R1-M2`, outcome: '1-0', verificationStatus: 'verified' },
    { fixtureId: `FIX-${group}-R2-M1`, outcome: '0-1', verificationStatus: 'verified' },
    { fixtureId: `FIX-${group}-R2-M2`, outcome: '1-0', verificationStatus: 'verified' },
    { fixtureId: `FIX-${group}-R3-M1`, outcome: '0-1', verificationStatus: 'verified' },
    { fixtureId: `FIX-${group}-R3-M2`, outcome: '1-0', verificationStatus: 'verified' },
  ]);

/**
 * Dev-only knockout simulation showing QF1 drawn (Playoff Required blocks SF1)
 * while QF2 and QF3 are completed and QF4 awaits play.
 */
export const SIMULATION_KNOCKOUT_QF_DRAW: KnockoutMatchSubmission[] = [
  { matchId: 'QF1', outcome: '1/2-1/2', verificationStatus: 'verified' },
  { matchId: 'QF2', outcome: '0-1', verificationStatus: 'verified' },
  { matchId: 'QF3', outcome: '1-0', verificationStatus: 'verified' },
];

/**
 * Dev-only completed knockout simulation resolving QF1 via configured playoff
 * and completing SF1, SF2, 3rd-Place Match, and Final to crown a Champion.
 */
export const SIMULATION_KNOCKOUT_COMPLETED: KnockoutMatchSubmission[] = [
  {
    matchId: 'QF1',
    outcome: '1/2-1/2',
    verificationStatus: 'verified',
    playoff: { format: 'Rapid 5+3 Tiebreak', outcome: '1-0' },
  },
  { matchId: 'QF2', outcome: '0-1', verificationStatus: 'verified' },
  { matchId: 'QF3', outcome: '1-0', verificationStatus: 'verified' },
  { matchId: 'QF4', outcome: '1-0', verificationStatus: 'verified' },
  { matchId: 'SF1', outcome: '1-0', verificationStatus: 'verified' },
  { matchId: 'SF2', outcome: '0-1', verificationStatus: 'verified' },
  { matchId: '3RD', outcome: '1-0', verificationStatus: 'verified' },
  { matchId: 'FINAL', outcome: '1-0', verificationStatus: 'verified' },
];
