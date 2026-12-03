import type { GroupFixture } from '../types/fixture';
import type { GroupCode, PlayerDirectorySlot } from '../types/player';
import type {
  CalculateStandingsInput,
  GroupLeaderboard,
  MatchResultOutcome,
  PlayerStandingRow,
  ResultValidationIssue,
  StandingQualificationState,
  SubmittedMatchResult,
  TournamentStandingsReport,
} from '../types/scoring';

const GROUP_CODES: GroupCode[] = ['A', 'B', 'C', 'D'];
const VALID_OUTCOMES = new Set<MatchResultOutcome>(['1-0', '0-1', '1/2-1/2']);
const FLOAT_EPSILON = 1e-9;

interface InternalPlayerRecord {
  slotNumber: number;
  seedNumber: number;
  groupCode: GroupCode;
  playerId: string | null;
  studentId: string | null;
  displayName: string;
  photoUrl: string | null;
  isRegistered: boolean;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  matches: {
    opponentSlot: number;
    scoreEarned: number;
  }[];
}

export interface ResultBatchValidation {
  verifiedResults: SubmittedMatchResult[];
  unverifiedCount: number;
  rejectedCount: number;
  issues: ResultValidationIssue[];
}

function getParticipantDisplay(slot: PlayerDirectorySlot): {
  playerId: string | null;
  studentId: string | null;
  displayName: string;
  photoUrl: string | null;
} {
  if (slot.isRegistered) {
    return {
      playerId: slot.id,
      studentId: slot.studentId,
      displayName: slot.name,
      photoUrl: slot.photoUrl,
    };
  }

  return {
    playerId: null,
    studentId: null,
    displayName: `Group ${slot.groupCode} · Seed ${slot.seedNumber} (Open Slot)`,
    photoUrl: null,
  };
}

/**
 * Validates submitted match results against known fixtures and enforces that
 * unverified or rejected results never enter public standings calculations.
 */
export function validateMatchResults(
  results: SubmittedMatchResult[],
  fixtures: GroupFixture[],
): ResultBatchValidation {
  const fixtureMap = new Map<string, GroupFixture>();
  for (const fixture of fixtures) {
    fixtureMap.set(fixture.id, fixture);
  }

  const seenVerifiedFixtures = new Set<string>();
  const verifiedResults: SubmittedMatchResult[] = [];
  const issues: ResultValidationIssue[] = [];
  let unverifiedCount = 0;
  let rejectedCount = 0;

  for (const result of results) {
    const fixture = fixtureMap.get(result.fixtureId);
    if (!fixture) {
      issues.push({
        fixtureId: result.fixtureId,
        reason: `Unknown fixture ID "${result.fixtureId}".`,
      });
      continue;
    }

    if (!VALID_OUTCOMES.has(result.outcome)) {
      issues.push({
        fixtureId: result.fixtureId,
        reason: `Invalid match outcome "${String(result.outcome)}". Expected 1-0, 0-1, or 1/2-1/2.`,
      });
      continue;
    }

    if (
      fixture.whitePlayer.slotNumber === fixture.blackPlayer.slotNumber
    ) {
      issues.push({
        fixtureId: result.fixtureId,
        reason: `Invalid fixture "${result.fixtureId}": White and Black cannot be the same slot.`,
      });
      continue;
    }

    if (result.verificationStatus === 'unverified') {
      unverifiedCount += 1;
      continue;
    }

    if (result.verificationStatus === 'rejected') {
      rejectedCount += 1;
      continue;
    }

    if (seenVerifiedFixtures.has(result.fixtureId)) {
      issues.push({
        fixtureId: result.fixtureId,
        reason: `Duplicate verified result for fixture "${result.fixtureId}".`,
      });
      continue;
    }

    seenVerifiedFixtures.add(result.fixtureId);
    verifiedResults.push(result);
  }

  return {
    verifiedResults,
    unverifiedCount,
    rejectedCount,
    issues,
  };
}

function getPointsPair(outcome: MatchResultOutcome): [whitePts: number, blackPts: number] {
  if (outcome === '1-0') return [1, 0];
  if (outcome === '0-1') return [0, 1];
  return [0.5, 0.5];
}

function numbersEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < FLOAT_EPSILON;
}

/**
 * Computes Head-to-Head mini-league points for a subgroup of tied players.
 * Returns null unless every pair in the subgroup has completed a verified match
 * against one another (applicable head-to-head).
 */
function computeApplicableHeadToHead(
  tiedSlots: number[],
  recordsBySlot: Map<number, InternalPlayerRecord>,
): Map<number, number> | null {
  if (tiedSlots.length < 2) return null;

  const tiedSet = new Set(tiedSlots);
  const h2hPoints = new Map<number, number>();

  for (const slot of tiedSlots) {
    const rec = recordsBySlot.get(slot);
    if (!rec) return null;

    const opponentsMetInGroup = new Set<number>();
    let subgroupScore = 0;

    for (const match of rec.matches) {
      if (tiedSet.has(match.opponentSlot)) {
        opponentsMetInGroup.add(match.opponentSlot);
        subgroupScore += match.scoreEarned;
      }
    }

    if (opponentsMetInGroup.size !== tiedSlots.length - 1) {
      return null;
    }

    h2hPoints.set(slot, subgroupScore);
  }

  return h2hPoints;
}

function rankRecordsWithTieBreaks(
  records: InternalPlayerRecord[],
  recordsBySlot: Map<number, InternalPlayerRecord>,
  buchholzBySlot: Map<number, number>,
  sbBySlot: Map<number, number>,
): PlayerStandingRow[] {
  // Group records first by primary Points descending
  const pointBuckets = new Map<number, InternalPlayerRecord[]>();
  for (const rec of records) {
    const key = Math.round(rec.points * 2); // exact half-point integer key
    const bucket = pointBuckets.get(key) ?? [];
    bucket.push(rec);
    pointBuckets.set(key, bucket);
  }

  const sortedPointKeys = [...pointBuckets.keys()].sort((a, b) => b - a);

  const orderedRows: PlayerStandingRow[] = [];
  let currentRank = 1;

  for (const pointKey of sortedPointKeys) {
    const tiedGroup = pointBuckets.get(pointKey)!;

    if (tiedGroup.length === 1) {
      const rec = tiedGroup[0];
      orderedRows.push({
        rank: currentRank,
        isTied: false,
        slotNumber: rec.slotNumber,
        seedNumber: rec.seedNumber,
        groupCode: rec.groupCode,
        playerId: rec.playerId,
        studentId: rec.studentId,
        displayName: rec.displayName,
        photoUrl: rec.photoUrl,
        isRegistered: rec.isRegistered,
        played: rec.played,
        wins: rec.wins,
        draws: rec.draws,
        losses: rec.losses,
        points: rec.points,
        headToHeadPoints: null,
        buchholz: buchholzBySlot.get(rec.slotNumber) ?? 0,
        sonnebornBerger: sbBySlot.get(rec.slotNumber) ?? 0,
        tieBreakApplied: rec.played > 0 ? 'points' : 'none',
        qualificationStatus: rec.played > 0 ? 'in_contention' : 'pending',
        requiresPlayoff: false,
      });
      currentRank += 1;
      continue;
    }

    const tiedSlotNumbers = tiedGroup.map((r) => r.slotNumber);
    const h2hMap = computeApplicableHeadToHead(tiedSlotNumbers, recordsBySlot);

    const enriched = tiedGroup.map((rec) => ({
      rec,
      h2h: h2hMap ? (h2hMap.get(rec.slotNumber) ?? 0) : null,
      buchholz: buchholzBySlot.get(rec.slotNumber) ?? 0,
      sb: sbBySlot.get(rec.slotNumber) ?? 0,
    }));

    // Deterministic sorting: H2H (if applicable) -> Buchholz -> Sonneborn-Berger -> slotNumber (display stability only)
    enriched.sort((a, b) => {
      if (a.h2h !== null && b.h2h !== null && !numbersEqual(a.h2h, b.h2h)) {
        return b.h2h - a.h2h;
      }
      if (!numbersEqual(a.buchholz, b.buchholz)) {
        return b.buchholz - a.buchholz;
      }
      if (!numbersEqual(a.sb, b.sb)) {
        return b.sb - a.sb;
      }
      return a.rec.slotNumber - b.rec.slotNumber;
    });

    // Assign ranks, preserving shared rank when all tie-breakers are identical
    let idx = 0;
    while (idx < enriched.length) {
      const anchor = enriched[idx];
      let endIdx = idx + 1;

      while (endIdx < enriched.length) {
        const candidate = enriched[endIdx];
        const sameH2h =
          (anchor.h2h === null && candidate.h2h === null) ||
          (anchor.h2h !== null &&
            candidate.h2h !== null &&
            numbersEqual(anchor.h2h, candidate.h2h));
        const sameBh = numbersEqual(anchor.buchholz, candidate.buchholz);
        const sameSb = numbersEqual(anchor.sb, candidate.sb);

        if (sameH2h && sameBh && sameSb) {
          endIdx += 1;
        } else {
          break;
        }
      }

      const subTiedCount = endIdx - idx;
      const isExactTie = subTiedCount > 1;
      const rankForSubgroup = currentRank + idx;

      for (let j = idx; j < endIdx; j += 1) {
        const item = enriched[j];
        let tieBreakApplied: PlayerStandingRow['tieBreakApplied'] = 'points';

        if (item.rec.played === 0) {
          tieBreakApplied = 'none';
        } else if (isExactTie) {
          tieBreakApplied = 'playoff_required';
        } else if (h2hMap !== null) {
          tieBreakApplied = 'head_to_head';
        } else if (
          enriched.some((other) => !numbersEqual(other.buchholz, item.buchholz))
        ) {
          tieBreakApplied = 'buchholz';
        } else {
          tieBreakApplied = 'sonneborn_berger';
        }

        orderedRows.push({
          rank: rankForSubgroup,
          isTied: isExactTie,
          slotNumber: item.rec.slotNumber,
          seedNumber: item.rec.seedNumber,
          groupCode: item.rec.groupCode,
          playerId: item.rec.playerId,
          studentId: item.rec.studentId,
          displayName: item.rec.displayName,
          photoUrl: item.rec.photoUrl,
          isRegistered: item.rec.isRegistered,
          played: item.rec.played,
          wins: item.rec.wins,
          draws: item.rec.draws,
          losses: item.rec.losses,
          points: item.rec.points,
          headToHeadPoints: item.h2h,
          buchholz: item.buchholz,
          sonnebornBerger: item.sb,
          tieBreakApplied,
          qualificationStatus: item.rec.played > 0 ? 'in_contention' : 'pending',
          requiresPlayoff: false,
        });
      }

      idx = endIdx;
    }

    currentRank += tiedGroup.length;
  }

  return orderedRows;
}

/**
 * Calculates verified group-wise leaderboards and the overall 16-player leaderboard.
 * Never selects a qualified player randomly when a qualification tie occurs.
 */
export function calculateTournamentStandings({
  slots,
  fixtures,
  results,
  qualifiersPerGroup = 2,
}: CalculateStandingsInput): TournamentStandingsReport {
  const validation = validateMatchResults(results, fixtures);
  const fixtureMap = new Map<string, GroupFixture>();
  for (const fixture of fixtures) {
    fixtureMap.set(fixture.id, fixture);
  }

  const recordsBySlot = new Map<number, InternalPlayerRecord>();
  for (const slot of slots) {
    const info = getParticipantDisplay(slot);
    recordsBySlot.set(slot.slotNumber, {
      slotNumber: slot.slotNumber,
      seedNumber: slot.seedNumber,
      groupCode: slot.groupCode,
      playerId: info.playerId,
      studentId: info.studentId,
      displayName: info.displayName,
      photoUrl: info.photoUrl,
      isRegistered: slot.isRegistered,
      played: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      points: 0,
      matches: [],
    });
  }

  const verifiedMatchesPerGroup: Record<GroupCode, number> = {
    A: 0,
    B: 0,
    C: 0,
    D: 0,
  };

  for (const verifiedResult of validation.verifiedResults) {
    const fixture = fixtureMap.get(verifiedResult.fixtureId)!;
    const whiteRec = recordsBySlot.get(fixture.whitePlayer.slotNumber);
    const blackRec = recordsBySlot.get(fixture.blackPlayer.slotNumber);

    if (!whiteRec || !blackRec) continue;

    const [whitePts, blackPts] = getPointsPair(verifiedResult.outcome);

    whiteRec.played += 1;
    blackRec.played += 1;
    whiteRec.points += whitePts;
    blackRec.points += blackPts;

    if (whitePts === 1) {
      whiteRec.wins += 1;
      blackRec.losses += 1;
    } else if (blackPts === 1) {
      blackRec.wins += 1;
      whiteRec.losses += 1;
    } else {
      whiteRec.draws += 1;
      blackRec.draws += 1;
    }

    whiteRec.matches.push({
      opponentSlot: blackRec.slotNumber,
      scoreEarned: whitePts,
    });
    blackRec.matches.push({
      opponentSlot: whiteRec.slotNumber,
      scoreEarned: blackPts,
    });

    verifiedMatchesPerGroup[fixture.groupCode] += 1;
  }

  // Compute Buchholz and Sonneborn-Berger after all player total points are accumulated
  const buchholzBySlot = new Map<number, number>();
  const sbBySlot = new Map<number, number>();

  for (const [slotNumber, rec] of recordsBySlot.entries()) {
    let buchholz = 0;
    let sonnebornBerger = 0;

    for (const match of rec.matches) {
      const opponent = recordsBySlot.get(match.opponentSlot);
      if (!opponent) continue;
      buchholz += opponent.points;
      sonnebornBerger += match.scoreEarned * opponent.points;
    }

    buchholzBySlot.set(slotNumber, buchholz);
    sbBySlot.set(slotNumber, sonnebornBerger);
  }

  const groupLeaderboards = {} as Record<GroupCode, GroupLeaderboard>;
  const playoffAlerts: TournamentStandingsReport['playoffAlerts'] = [];

  for (const groupCode of GROUP_CODES) {
    const groupRecords = [...recordsBySlot.values()].filter(
      (r) => r.groupCode === groupCode,
    );
    const rankedRows = rankRecordsWithTieBreaks(
      groupRecords,
      recordsBySlot,
      buchholzBySlot,
      sbBySlot,
    );

    const totalGroupMatches = fixtures.filter(
      (f) => f.groupCode === groupCode,
    ).length;
    const matchesPlayed = verifiedMatchesPerGroup[groupCode];
    const isGroupComplete = totalGroupMatches > 0 && matchesPlayed >= totalGroupMatches;

    let groupPlayoffRequired = false;
    const playoffSlots: number[] = [];

    if (isGroupComplete && rankedRows.length > 0) {
      // Count how many players share each rank to detect ties straddling the Top 2 cutoff
      const rankCounts = new Map<number, PlayerStandingRow[]>();
      for (const row of rankedRows) {
        const list = rankCounts.get(row.rank) ?? [];
        list.push(row);
        rankCounts.set(row.rank, list);
      }

      for (const row of rankedRows) {
        const sameRankGroup = rankCounts.get(row.rank) ?? [row];
        const groupStartPos = row.rank;
        const groupEndPos = row.rank + sameRankGroup.length - 1;

        let status: StandingQualificationState;

        if (groupEndPos <= qualifiersPerGroup) {
          status = 'qualified';
        } else if (groupStartPos > qualifiersPerGroup) {
          status = 'eliminated';
        } else {
          // Tie straddles the qualification cutoff (e.g. tied for 2nd & 3rd, or 3-way tie for 1st-3rd)
          status = 'playoff_required';
          row.requiresPlayoff = true;
          row.tieBreakApplied = 'playoff_required';
          groupPlayoffRequired = true;
          playoffSlots.push(row.slotNumber);
        }

        row.qualificationStatus = status;
      }

      if (groupPlayoffRequired) {
        playoffAlerts.push({
          groupCode,
          tiedSlotNumbers: playoffSlots,
          reason: `Group ${groupCode} slots ${playoffSlots.join(', ')} remain tied across Points, Head-to-Head, Buchholz, and Sonneborn-Berger for qualification. A playoff match is required.`,
        });
      }
    }

    groupLeaderboards[groupCode] = {
      groupCode,
      groupName: `Group ${groupCode}`,
      matchesPlayed,
      totalGroupMatches,
      isGroupComplete,
      playoffRequired: groupPlayoffRequired,
      playoffSlots,
      rows: rankedRows,
    };
  }

  // Overall 16-player leaderboard
  const allRecords = [...recordsBySlot.values()];
  const overallLeaderboard = rankRecordsWithTieBreaks(
    allRecords,
    recordsBySlot,
    buchholzBySlot,
    sbBySlot,
  );

  // Sync qualificationStatus from group standings onto overallLeaderboard
  const groupStatusBySlot = new Map<
    number,
    { status: StandingQualificationState; requiresPlayoff: boolean }
  >();
  for (const groupCode of GROUP_CODES) {
    for (const row of groupLeaderboards[groupCode].rows) {
      groupStatusBySlot.set(row.slotNumber, {
        status: row.qualificationStatus,
        requiresPlayoff: row.requiresPlayoff,
      });
    }
  }

  for (const row of overallLeaderboard) {
    const sync = groupStatusBySlot.get(row.slotNumber);
    if (sync) {
      row.qualificationStatus = sync.status;
      row.requiresPlayoff = sync.requiresPlayoff;
    }
  }

  return {
    groupLeaderboards,
    overallLeaderboard,
    verifiedResultsCount: validation.verifiedResults.length,
    unverifiedResultsCount: validation.unverifiedCount,
    rejectedResultsCount: validation.rejectedCount,
    validationIssues: validation.issues,
    playoffAlerts,
  };
}
