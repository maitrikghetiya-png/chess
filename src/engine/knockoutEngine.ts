import type { GroupCode } from '../types/player';
import type {
  KnockoutBracketReport,
  KnockoutMatch,
  KnockoutMatchId,
  KnockoutMatchSubmission,
  KnockoutParticipant,
  KnockoutStage,
  KnockoutValidationIssue,
} from '../types/knockout';
import type { MatchResultOutcome, TournamentStandingsReport } from '../types/scoring';

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];
const VALID_OUTCOMES = new Set<MatchResultOutcome>(['1-0', '0-1', '1/2-1/2']);

interface KnockoutMatchDefinition {
  id: KnockoutMatchId;
  stage: KnockoutStage;
  title: string;
  whitePlaceholder: string;
  blackPlaceholder: string;
  feedsWinnerTo: KnockoutMatchId | 'CHAMPION';
  feedsLoserTo: KnockoutMatchId | 'THIRD_PLACE' | null;
}

const MATCH_DEFINITIONS: Record<KnockoutMatchId, KnockoutMatchDefinition> = {
  QF1: {
    id: 'QF1',
    stage: 'quarterfinal',
    title: 'Quarter-Final 1',
    whitePlaceholder: 'A1 (Group A Winner)',
    blackPlaceholder: 'B2 (Group B Runner-Up)',
    feedsWinnerTo: 'SF1',
    feedsLoserTo: null,
  },
  QF2: {
    id: 'QF2',
    stage: 'quarterfinal',
    title: 'Quarter-Final 2',
    whitePlaceholder: 'B1 (Group B Winner)',
    blackPlaceholder: 'A2 (Group A Runner-Up)',
    feedsWinnerTo: 'SF2',
    feedsLoserTo: null,
  },
  QF3: {
    id: 'QF3',
    stage: 'quarterfinal',
    title: 'Quarter-Final 3',
    whitePlaceholder: 'C1 (Group C Winner)',
    blackPlaceholder: 'D2 (Group D Runner-Up)',
    feedsWinnerTo: 'SF1',
    feedsLoserTo: null,
  },
  QF4: {
    id: 'QF4',
    stage: 'quarterfinal',
    title: 'Quarter-Final 4',
    whitePlaceholder: 'D1 (Group D Winner)',
    blackPlaceholder: 'C2 (Group C Runner-Up)',
    feedsWinnerTo: 'SF2',
    feedsLoserTo: null,
  },
  SF1: {
    id: 'SF1',
    stage: 'semifinal',
    title: 'Semi-Final 1',
    whitePlaceholder: 'Winner QF1',
    blackPlaceholder: 'Winner QF3',
    feedsWinnerTo: 'FINAL',
    feedsLoserTo: '3RD',
  },
  SF2: {
    id: 'SF2',
    stage: 'semifinal',
    title: 'Semi-Final 2',
    whitePlaceholder: 'Winner QF2',
    blackPlaceholder: 'Winner QF4',
    feedsWinnerTo: 'FINAL',
    feedsLoserTo: '3RD',
  },
  '3RD': {
    id: '3RD',
    stage: 'third_place',
    title: 'Third-Place Match',
    whitePlaceholder: 'Loser SF1',
    blackPlaceholder: 'Loser SF2',
    feedsWinnerTo: 'CHAMPION', // Resolves 3rd place podium seat
    feedsLoserTo: null,
  },
  FINAL: {
    id: 'FINAL',
    stage: 'final',
    title: 'Championship Final',
    whitePlaceholder: 'Winner SF1',
    blackPlaceholder: 'Winner SF2',
    feedsWinnerTo: 'CHAMPION',
    feedsLoserTo: null,
  },
};

const MATCH_ORDER: KnockoutMatchId[] = [
  'QF1',
  'QF2',
  'QF3',
  'QF4',
  'SF1',
  'SF2',
  '3RD',
  'FINAL',
];

function extractVerifiedQualifiers(standings: TournamentStandingsReport): {
  isReady: boolean;
  blockReason: string | null;
  bySeedLabel: Map<string, KnockoutParticipant>;
  qualifiers: KnockoutParticipant[];
} {
  const bySeedLabel = new Map<string, KnockoutParticipant>();
  const qualifiers: KnockoutParticipant[] = [];
  const incompleteGroups: GroupCode[] = [];
  const playoffGroups: GroupCode[] = [];

  for (const groupCode of GROUP_CODES) {
    const group = standings.groupLeaderboards[groupCode];
    if (!group || !group.isGroupComplete) {
      incompleteGroups.push(groupCode);
      continue;
    }
    if (group.playoffRequired) {
      playoffGroups.push(groupCode);
    }
  }

  if (incompleteGroups.length > 0) {
    return {
      isReady: false,
      blockReason: `Awaiting verified completion of all group-stage matches (pending: Group ${incompleteGroups.join(', Group ')}).`,
      bySeedLabel,
      qualifiers,
    };
  }

  if (playoffGroups.length > 0) {
    return {
      isReady: false,
      blockReason: `Group qualification playoff required before knockout seeding (Group ${playoffGroups.join(', Group ')}).`,
      bySeedLabel,
      qualifiers,
    };
  }

  const seenSlots = new Set<number>();

  for (const groupCode of GROUP_CODES) {
    const group = standings.groupLeaderboards[groupCode];
    const qualifiedRows = group.rows.filter(
      (row) => row.qualificationStatus === 'qualified',
    );

    if (qualifiedRows.length !== 2) {
      return {
        isReady: false,
        blockReason: `Group ${groupCode} must produce exactly 2 qualified players (found ${qualifiedRows.length}).`,
        bySeedLabel: new Map(),
        qualifiers: [],
      };
    }

    qualifiedRows.forEach((row, index) => {
      if (seenSlots.has(row.slotNumber)) {
        return;
      }
      seenSlots.add(row.slotNumber);

      const groupRank = (index + 1) as 1 | 2;
      const seedLabel = `${groupCode}${groupRank}`;
      const participant: KnockoutParticipant = {
        slotNumber: row.slotNumber,
        playerId: row.playerId,
        studentId: row.studentId,
        displayName: row.displayName,
        photoUrl: row.photoUrl,
        groupCode,
        groupRank,
        seedLabel,
        isRegistered: row.isRegistered,
      };
      bySeedLabel.set(seedLabel, participant);
      qualifiers.push(participant);
    });
  }

  if (seenSlots.size !== 8 || bySeedLabel.size !== 8) {
    return {
      isReady: false,
      blockReason: 'Duplicate or missing qualifier detected; knockout seeding aborted.',
      bySeedLabel: new Map(),
      qualifiers: [],
    };
  }

  return {
    isReady: true,
    blockReason: null,
    bySeedLabel,
    qualifiers,
  };
}

function indexVerifiedSubmissions(
  submissions: KnockoutMatchSubmission[],
): {
  byMatchId: Map<KnockoutMatchId, KnockoutMatchSubmission>;
  issues: KnockoutValidationIssue[];
  ignoredUnverifiedCount: number;
} {
  const byMatchId = new Map<KnockoutMatchId, KnockoutMatchSubmission>();
  const issues: KnockoutValidationIssue[] = [];
  let ignoredUnverifiedCount = 0;

  for (const sub of submissions) {
    if (!MATCH_DEFINITIONS[sub.matchId]) {
      issues.push({
        matchId: sub.matchId,
        reason: `Unknown knockout match ID "${String(sub.matchId)}".`,
      });
      continue;
    }

    if (!VALID_OUTCOMES.has(sub.outcome)) {
      issues.push({
        matchId: sub.matchId,
        reason: `Invalid outcome "${String(sub.outcome)}" for ${sub.matchId}.`,
      });
      continue;
    }

    if (sub.verificationStatus === 'unverified') {
      ignoredUnverifiedCount += 1;
      continue;
    }

    if (sub.verificationStatus === 'rejected') {
      continue;
    }

    if (byMatchId.has(sub.matchId)) {
      issues.push({
        matchId: sub.matchId,
        reason: `Duplicate verified result submitted for ${sub.matchId}. Duplicate advancement prevented.`,
      });
      continue;
    }

    byMatchId.set(sub.matchId, sub);
  }

  return { byMatchId, issues, ignoredUnverifiedCount };
}

function resolveKnockoutMatch(
  matchId: KnockoutMatchId,
  whitePlayer: KnockoutParticipant | null,
  blackPlayer: KnockoutParticipant | null,
  submission: KnockoutMatchSubmission | undefined,
  isQualificationReady: boolean,
  validationIssues: KnockoutValidationIssue[],
): KnockoutMatch {
  const def = MATCH_DEFINITIONS[matchId];

  const baseMatch: KnockoutMatch = {
    id: def.id,
    stage: def.stage,
    title: def.title,
    whitePlaceholder: def.whitePlaceholder,
    blackPlaceholder: def.blackPlaceholder,
    whitePlayer,
    blackPlayer,
    status: 'awaiting_participants',
    outcome: null,
    playoff: null,
    resultDisplay: null,
    requiresPlayoff: false,
    winner: null,
    loser: null,
    feedsWinnerTo: def.feedsWinnerTo,
    feedsLoserTo: def.feedsLoserTo,
  };

  if (!isQualificationReady || !whitePlayer || !blackPlayer) {
    if (submission) {
      validationIssues.push({
        matchId,
        reason: `Invalid advancement: cannot record verified result for ${matchId} before both qualified participants are determined.`,
      });
    }
    return baseMatch;
  }

  if (whitePlayer.slotNumber === blackPlayer.slotNumber) {
    validationIssues.push({
      matchId,
      reason: `Duplicate participant detected in ${matchId} (slot #${whitePlayer.slotNumber}).`,
    });
    return baseMatch;
  }

  if (!submission) {
    return {
      ...baseMatch,
      status: 'scheduled',
    };
  }

  if (submission.outcome === '1-0') {
    return {
      ...baseMatch,
      status: 'completed',
      outcome: '1-0',
      resultDisplay: '1-0',
      winner: whitePlayer,
      loser: blackPlayer,
    };
  }

  if (submission.outcome === '0-1') {
    return {
      ...baseMatch,
      status: 'completed',
      outcome: '0-1',
      resultDisplay: '0-1',
      winner: blackPlayer,
      loser: whitePlayer,
    };
  }

  // Drawn knockout match: MUST require a configured playoff to advance
  const playoff = submission.playoff ?? null;
  const hasValidPlayoffFormat = Boolean(playoff?.format && playoff.format.trim().length > 0);
  const hasDecisivePlayoffOutcome =
    playoff?.outcome === '1-0' || playoff?.outcome === '0-1';

  if (!playoff || !hasValidPlayoffFormat || !hasDecisivePlayoffOutcome) {
    if (playoff && (!hasValidPlayoffFormat || !hasDecisivePlayoffOutcome)) {
      validationIssues.push({
        matchId,
        reason: `Drawn match ${matchId} has an incomplete playoff configuration. A valid format and decisive outcome (1-0 or 0-1) are required.`,
      });
    }

    return {
      ...baseMatch,
      status: 'playoff_required',
      outcome: '1/2-1/2',
      playoff: null,
      resultDisplay: '1/2-1/2 · Playoff Required',
      requiresPlayoff: true,
      winner: null,
      loser: null,
    };
  }

  const playoffWinner = playoff.outcome === '1-0' ? whitePlayer : blackPlayer;
  const playoffLoser = playoff.outcome === '1-0' ? blackPlayer : whitePlayer;

  return {
    ...baseMatch,
    status: 'completed',
    outcome: '1/2-1/2',
    playoff: {
      format: playoff.format.trim(),
      outcome: playoff.outcome,
    },
    resultDisplay: `1/2-1/2 (${playoff.format.trim()}: ${playoff.outcome})`,
    requiresPlayoff: false,
    winner: playoffWinner,
    loser: playoffLoser,
  };
}

/**
 * Computes full knockout qualification and progression from verified group standings
 * and verified knockout results, preventing invalid or duplicate advancement.
 */
export function buildKnockoutBracket(
  standings: TournamentStandingsReport,
  knockoutSubmissions: KnockoutMatchSubmission[] = [],
): KnockoutBracketReport {
  const qualification = extractVerifiedQualifiers(standings);
  const indexed = indexVerifiedSubmissions(knockoutSubmissions);
  const validationIssues: KnockoutValidationIssue[] = [...indexed.issues];

  const bySeed = qualification.bySeedLabel;

  // Quarter-finals: QF1: A1 vs B2, QF2: B1 vs A2, QF3: C1 vs D2, QF4: D1 vs C2
  const qf1 = resolveKnockoutMatch(
    'QF1',
    bySeed.get('A1') ?? null,
    bySeed.get('B2') ?? null,
    indexed.byMatchId.get('QF1'),
    qualification.isReady,
    validationIssues,
  );
  const qf2 = resolveKnockoutMatch(
    'QF2',
    bySeed.get('B1') ?? null,
    bySeed.get('A2') ?? null,
    indexed.byMatchId.get('QF2'),
    qualification.isReady,
    validationIssues,
  );
  const qf3 = resolveKnockoutMatch(
    'QF3',
    bySeed.get('C1') ?? null,
    bySeed.get('D2') ?? null,
    indexed.byMatchId.get('QF3'),
    qualification.isReady,
    validationIssues,
  );
  const qf4 = resolveKnockoutMatch(
    'QF4',
    bySeed.get('D1') ?? null,
    bySeed.get('C2') ?? null,
    indexed.byMatchId.get('QF4'),
    qualification.isReady,
    validationIssues,
  );

  // Semi-finals: SF1: Winner QF1 vs Winner QF3, SF2: Winner QF2 vs Winner QF4
  const sf1 = resolveKnockoutMatch(
    'SF1',
    qf1.winner,
    qf3.winner,
    indexed.byMatchId.get('SF1'),
    qualification.isReady,
    validationIssues,
  );
  const sf2 = resolveKnockoutMatch(
    'SF2',
    qf2.winner,
    qf4.winner,
    indexed.byMatchId.get('SF2'),
    qualification.isReady,
    validationIssues,
  );

  // Third-place match: Loser SF1 vs Loser SF2
  const thirdPlaceMatch = resolveKnockoutMatch(
    '3RD',
    sf1.loser,
    sf2.loser,
    indexed.byMatchId.get('3RD'),
    qualification.isReady,
    validationIssues,
  );

  // Final: Winner SF1 vs Winner SF2
  const finalMatch = resolveKnockoutMatch(
    'FINAL',
    sf1.winner,
    sf2.winner,
    indexed.byMatchId.get('FINAL'),
    qualification.isReady,
    validationIssues,
  );

  const matches: Record<KnockoutMatchId, KnockoutMatch> = {
    QF1: qf1,
    QF2: qf2,
    QF3: qf3,
    QF4: qf4,
    SF1: sf1,
    SF2: sf2,
    '3RD': thirdPlaceMatch,
    FINAL: finalMatch,
  };

  const orderedMatches = MATCH_ORDER.map((id) => matches[id]);
  const playoffRequiredMatches = orderedMatches
    .filter((match) => match.requiresPlayoff)
    .map((match) => match.id);

  return {
    isQualificationReady: qualification.isReady,
    qualificationBlockReason: qualification.blockReason,
    qualifiers: qualification.qualifiers,
    matches,
    orderedMatches,
    champion: finalMatch.winner,
    runnerUp: finalMatch.loser,
    thirdPlace: thirdPlaceMatch.winner,
    playoffRequiredMatches,
    validationIssues,
    ignoredUnverifiedCount: indexed.ignoredUnverifiedCount,
  };
}
