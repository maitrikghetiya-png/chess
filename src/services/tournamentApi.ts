import type { GroupFixture, MatchStatus } from '../types/fixture';
import type {
  KnockoutBracketReport,
  KnockoutMatchId,
  KnockoutPlayoffConfig,
} from '../types/knockout';
import type { GroupCode, PlayerDirectorySlot } from '../types/player';
import type {
  MatchResultOutcome,
  ResultVerificationStatus,
  SubmittedMatchResult,
  TournamentStandingsReport,
} from '../types/scoring';
import type { AnnouncementItem } from '../types/tournament';

export interface PublicTournamentSnapshot {
  tournament: {
    id: string;
    slug: string;
    title: string;
    tagline: string;
    season: string;
    status: string;
    startDate: string | null;
    venue: string | null;
  } | null;
  slots: PlayerDirectorySlot[];
  fixtures: GroupFixture[];
  verifiedResults: SubmittedMatchResult[];
  standings: TournamentStandingsReport;
  knockout: KnockoutBracketReport;
  announcements: AnnouncementItem[];
  updatedAt: string;
}

export interface AdminResultRecord {
  id: string;
  matchId: string;
  fixtureCode: string;
  groupCode: GroupCode;
  roundNumber: number;
  whiteName: string;
  blackName: string;
  outcome: MatchResultOutcome;
  verificationStatus: ResultVerificationStatus;
  submittedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
}

export interface AdminAnnouncementRecord {
  id: string;
  title: string;
  summary: string;
  category: string;
  isPinned: boolean;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
}

export interface AdminAuditLogRecord {
  id: number;
  tournament_id: string | null;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminOverviewSnapshot extends PublicTournamentSnapshot {
  allMatchResults: AdminResultRecord[];
  allAnnouncements: AdminAnnouncementRecord[];
  auditLogs: AdminAuditLogRecord[];
}

export interface AdminProfileInfo {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'arbiter';
}

export interface PublicSnapshotResponse {
  configured: boolean;
  data: PublicTournamentSnapshot | null;
}

async function authorizedJson<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(init.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : `Request failed with status ${response.status}`,
    );
  }
  return payload as T;
}

export async function fetchPublicTournamentState(
  slug?: string,
  signal?: AbortSignal,
): Promise<PublicSnapshotResponse> {
  const query = slug ? `?slug=${encodeURIComponent(slug)}` : '';
  const response = await fetch(`/api/tournament/public${query}`, { signal });
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return (await response.json()) as PublicSnapshotResponse;
}

export async function verifyAdminSessionApi(
  accessToken: string,
): Promise<{ profile: AdminProfileInfo }> {
  return authorizedJson<{ profile: AdminProfileInfo }>('/api/admin/me', accessToken, {
    method: 'GET',
  });
}

export async function fetchAdminOverviewApi(
  accessToken: string,
): Promise<{ configured: boolean; data: AdminOverviewSnapshot | null }> {
  return authorizedJson<{ configured: boolean; data: AdminOverviewSnapshot | null }>(
    '/api/admin/overview',
    accessToken,
    { method: 'GET' },
  );
}

export async function saveTournamentSettingsApi(
  params: {
    tournamentId?: string | null;
    title: string;
    tagline: string;
    season: string;
    status: 'setup' | 'registration' | 'group_stage' | 'knockout_stage' | 'completed';
    startDate: string | null;
    venue: string | null;
  },
  accessToken: string,
): Promise<{ tournamentId: string }> {
  return authorizedJson('/api/admin/tournament/settings', accessToken, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function upsertPlayerApi(
  params: {
    tournamentId: string;
    slotNumber: number;
    studentId: string;
    fullName: string;
    photoUrl?: string | null;
    groupCode: GroupCode;
    seedNumber: number;
  },
  accessToken: string,
) {
  return authorizedJson('/api/admin/players', accessToken, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function removePlayerApi(
  tournamentId: string,
  playerId: string,
  accessToken: string,
) {
  return authorizedJson(
    `/api/admin/players/${encodeURIComponent(playerId)}?tournamentId=${encodeURIComponent(tournamentId)}`,
    accessToken,
    { method: 'DELETE' },
  );
}

export async function assignPlayerGroupApi(
  params: {
    tournamentId: string;
    playerId: string;
    groupCode: GroupCode;
    seedNumber: number;
  },
  accessToken: string,
) {
  return authorizedJson('/api/admin/groups/assign', accessToken, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function generateOfficialFixtures(
  tournamentId: string,
  accessToken: string,
): Promise<{ count: number }> {
  return authorizedJson('/api/admin/fixtures/generate', accessToken, {
    method: 'POST',
    body: JSON.stringify({ tournamentId }),
  });
}

export async function updateFixtureStatusApi(
  params: {
    tournamentId: string;
    fixtureCode: string;
    status: MatchStatus;
  },
  accessToken: string,
) {
  return authorizedJson(
    `/api/admin/fixtures/${encodeURIComponent(params.fixtureCode)}/status`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({
        tournamentId: params.tournamentId,
        status: params.status,
      }),
    },
  );
}

export async function submitAndVerifyGroupResult(params: {
  tournamentId: string;
  fixtureCode: string;
  outcome: MatchResultOutcome;
  verificationStatus: ResultVerificationStatus;
  rejectionReason?: string | null;
  accessToken: string;
}) {
  return authorizedJson('/api/admin/results/submit', params.accessToken, {
    method: 'POST',
    body: JSON.stringify({
      tournamentId: params.tournamentId,
      fixtureCode: params.fixtureCode,
      outcome: params.outcome,
      verificationStatus: params.verificationStatus,
      rejectionReason: params.rejectionReason ?? null,
    }),
  });
}

export async function reviewMatchResultApi(
  params: {
    resultId: string;
    verificationStatus: 'verified' | 'rejected';
    rejectionReason?: string | null;
  },
  accessToken: string,
) {
  return authorizedJson(
    `/api/admin/results/${encodeURIComponent(params.resultId)}/review`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        verificationStatus: params.verificationStatus,
        rejectionReason: params.rejectionReason ?? null,
      }),
    },
  );
}

export async function recalculateStandingsApi(
  tournamentId: string,
  accessToken: string,
) {
  return authorizedJson('/api/admin/standings/recalculate', accessToken, {
    method: 'POST',
    body: JSON.stringify({ tournamentId }),
  });
}

export async function submitAndVerifyKnockoutMatch(params: {
  tournamentId: string;
  matchCode: KnockoutMatchId;
  outcome: MatchResultOutcome;
  playoff?: KnockoutPlayoffConfig | null;
  verificationStatus: ResultVerificationStatus;
  accessToken: string;
}) {
  return authorizedJson('/api/admin/knockout/verify', params.accessToken, {
    method: 'POST',
    body: JSON.stringify({
      tournamentId: params.tournamentId,
      matchCode: params.matchCode,
      outcome: params.outcome,
      playoff: params.playoff ?? null,
      verificationStatus: params.verificationStatus,
    }),
  });
}

export async function createAnnouncementApi(
  params: {
    tournamentId: string;
    title: string;
    summary: string;
    category: string;
    isPinned: boolean;
    isPublished: boolean;
  },
  accessToken: string,
) {
  return authorizedJson('/api/admin/announcements', accessToken, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function updateAnnouncementApi(
  params: {
    announcementId: string;
    isPublished?: boolean;
    isPinned?: boolean;
  },
  accessToken: string,
) {
  return authorizedJson(
    `/api/admin/announcements/${encodeURIComponent(params.announcementId)}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({
        isPublished: params.isPublished,
        isPinned: params.isPinned,
      }),
    },
  );
}

export async function deleteAnnouncementApi(
  announcementId: string,
  accessToken: string,
) {
  return authorizedJson(
    `/api/admin/announcements/${encodeURIComponent(announcementId)}`,
    accessToken,
    { method: 'DELETE' },
  );
}
