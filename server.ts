import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import {
  createRequireRole,
  type AuthenticatedRequest,
  type TokenVerifierDeps,
} from './src/server/authMiddleware.ts';
import { isSupabaseServerConfigured } from './src/server/supabaseAdmin.ts';
import {
  assignPlayerGroupInDb,
  createAnnouncementInDb,
  deleteAnnouncementInDb,
  fetchAdminOverviewSnapshot,
  fetchAuditLogsFromDb,
  fetchPublicTournamentSnapshot,
  generateFixturesInDb,
  initializeOrUpdateTournamentSettings,
  removePlayerFromSlot,
  reviewMatchResultById,
  syncStandingsAndKnockoutInDb,
  updateAnnouncementInDb,
  updateMatchStatusInDb,
  upsertPlayerInSlot,
  verifyAndSaveGroupMatchResult,
  verifyAndSaveKnockoutMatch,
} from './src/server/tournamentService.ts';
import type { MatchStatus } from './src/types/fixture.ts';
import type { KnockoutMatchId } from './src/types/knockout.ts';
import type { GroupCode } from './src/types/player.ts';
import type {
  MatchResultOutcome,
  ResultVerificationStatus,
} from './src/types/scoring.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_OUTCOMES = new Set<MatchResultOutcome>(['1-0', '0-1', '1/2-1/2']);
const VALID_VERIFICATION_STATUSES = new Set<ResultVerificationStatus>([
  'unverified',
  'verified',
  'rejected',
]);
const VALID_KNOCKOUT_CODES = new Set<KnockoutMatchId>([
  'QF1',
  'QF2',
  'QF3',
  'QF4',
  'SF1',
  'SF2',
  '3RD',
  'FINAL',
]);
const VALID_GROUP_CODES = new Set<GroupCode>(['A', 'B', 'C', 'D']);
const VALID_MATCH_STATUSES = new Set<MatchStatus>([
  'scheduled',
  'in_progress',
  'completed',
  'postponed',
]);
const VALID_TOURNAMENT_STATUSES = new Set([
  'setup',
  'registration',
  'group_stage',
  'knockout_stage',
  'completed',
]);

export interface CreateAppOptions {
  tokenVerifierDeps?: TokenVerifierDeps;
  skipViteMiddleware?: boolean;
}

export async function createApp(options: CreateAppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  const requireAdmin = createRequireRole(['admin'], options.tokenVerifierDeps);
  const requireArbiterOrAdmin = createRequireRole(
    ['admin', 'arbiter'],
    options.tokenVerifierDeps,
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      supabaseConfigured: isSupabaseServerConfigured(),
    });
  });

  app.get('/api/tournament/public', async (req, res) => {
    if (!isSupabaseServerConfigured()) {
      res.json({
        configured: false,
        data: null,
      });
      return;
    }

    const slug =
      typeof req.query.slug === 'string' && /^[a-z0-9-]+$/.test(req.query.slug)
        ? req.query.slug
        : undefined;

    try {
      const snapshot = await fetchPublicTournamentSnapshot(slug);
      res.json({
        configured: true,
        data: snapshot,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (
        msg === 'Failed to load tournament metadata.' ||
        msg === 'Failed to query tournament state from Supabase.'
      ) {
        res.json({
          configured: false,
          data: null,
        });
        return;
      }
      console.error('Error loading public tournament state:', error);
      res.status(500).json({ error: 'Unable to load tournament data.' });
    }
  });

  // Protected Admin/Arbiter session check — verifies JWT + profile role server-side
  app.get('/api/admin/me', requireArbiterOrAdmin, (req: AuthenticatedRequest, res) => {
    res.json({ profile: req.adminUser });
  });

  app.get('/api/admin/overview', requireArbiterOrAdmin, async (_req, res) => {
    try {
      const snapshot = await fetchAdminOverviewSnapshot();
      res.json({
        configured: isSupabaseServerConfigured(),
        data: snapshot,
      });
    } catch (error) {
      console.error('Error loading admin overview:', error);
      res.status(500).json({ error: 'Unable to load admin dashboard data.' });
    }
  });

  // Tournament Settings & Initialization (Admin-only)
  app.post(
    '/api/admin/tournament/settings',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const tagline =
        typeof req.body?.tagline === 'string' && req.body.tagline.trim()
          ? req.body.tagline.trim()
          : 'THINK. PLAY. WIN.';
      const season = typeof req.body?.season === 'string' ? req.body.season.trim() : '2026';
      const status = typeof req.body?.status === 'string' ? req.body.status : 'setup';
      const startDate =
        typeof req.body?.startDate === 'string' && req.body.startDate.trim()
          ? req.body.startDate.trim()
          : null;
      const venue =
        typeof req.body?.venue === 'string' && req.body.venue.trim()
          ? req.body.venue.trim()
          : null;
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : null;

      if (title.length < 3 || !VALID_TOURNAMENT_STATUSES.has(status)) {
        res.status(400).json({ error: 'Invalid tournament title or status.' });
        return;
      }

      try {
        const result = await initializeOrUpdateTournamentSettings({
          tournamentId,
          title,
          tagline,
          season,
          status: status as
            | 'setup'
            | 'registration'
            | 'group_stage'
            | 'knockout_stage'
            | 'completed',
          startDate,
          venue,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to save tournament settings.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Player Management (Admin-only)
  app.post('/api/admin/players', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const tournamentId =
      typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
    const slotNumber = Number(req.body?.slotNumber);
    const studentId =
      typeof req.body?.studentId === 'string' ? req.body.studentId.trim() : '';
    const fullName =
      typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const photoUrl = typeof req.body?.photoUrl === 'string' ? req.body.photoUrl : null;
    const groupCode = req.body?.groupCode as GroupCode;
    const seedNumber = Number(req.body?.seedNumber);

    if (
      !tournamentId ||
      !Number.isInteger(slotNumber) ||
      slotNumber < 1 ||
      slotNumber > 16 ||
      studentId.length < 3 ||
      fullName.length < 2 ||
      !VALID_GROUP_CODES.has(groupCode) ||
      !Number.isInteger(seedNumber) ||
      seedNumber < 1 ||
      seedNumber > 4
    ) {
      res.status(400).json({ error: 'Invalid player registration payload.' });
      return;
    }

    try {
      const player = await upsertPlayerInSlot({
        tournamentId,
        slotNumber,
        studentId,
        fullName,
        photoUrl,
        groupCode,
        seedNumber,
        actorId: req.adminUser!.id,
      });
      res.json({ player });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to save player.';
      res.status(400).json({ error: message });
    }
  });

  app.delete(
    '/api/admin/players/:playerId',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.query.tournamentId === 'string' ? req.query.tournamentId.trim() : '';
      const playerId = String(req.params.playerId || '').trim();
      if (!tournamentId || !playerId) {
        res.status(400).json({ error: 'tournamentId and playerId are required.' });
        return;
      }

      try {
        const result = await removePlayerFromSlot({
          tournamentId,
          playerId,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to remove player.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Group Management (Admin-only)
  app.post(
    '/api/admin/groups/assign',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
      const playerId =
        typeof req.body?.playerId === 'string' ? req.body.playerId.trim() : '';
      const groupCode = req.body?.groupCode as GroupCode;
      const seedNumber = Number(req.body?.seedNumber);

      if (
        !tournamentId ||
        !playerId ||
        !VALID_GROUP_CODES.has(groupCode) ||
        !Number.isInteger(seedNumber) ||
        seedNumber < 1 ||
        seedNumber > 4
      ) {
        res.status(400).json({ error: 'Invalid group assignment payload.' });
        return;
      }

      try {
        const result = await assignPlayerGroupInDb({
          tournamentId,
          playerId,
          groupCode,
          seedNumber,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to assign player to group.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Fixture Management (Admin-only for generation; Admin/Arbiter for live status updates)
  app.post(
    '/api/admin/fixtures/generate',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
      if (!tournamentId) {
        res.status(400).json({ error: 'tournamentId is required.' });
        return;
      }

      try {
        const result = await generateFixturesInDb({
          tournamentId,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to generate fixtures.';
        res.status(400).json({ error: message });
      }
    },
  );

  app.patch(
    '/api/admin/fixtures/:fixtureCode/status',
    requireArbiterOrAdmin,
    async (req: AuthenticatedRequest, res) => {
      const fixtureCode = String(req.params.fixtureCode || '').trim();
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
      const status = req.body?.status as MatchStatus;
      const scheduledAt =
        typeof req.body?.scheduledAt === 'string' ? req.body.scheduledAt : undefined;

      if (
        !tournamentId ||
        !/^FIX-[A-D]-R[1-3]-M[1-2]$/.test(fixtureCode) ||
        !VALID_MATCH_STATUSES.has(status)
      ) {
        res.status(400).json({ error: 'Invalid fixture status update payload.' });
        return;
      }

      try {
        const result = await updateMatchStatusInDb({
          tournamentId,
          fixtureCode,
          status,
          scheduledAt,
          actorId: req.adminUser!.id,
        });
        res.json({ match: result });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to update match status.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Result Entry & Verification (Admin or Arbiter)
  app.post(
    '/api/admin/results/submit',
    requireArbiterOrAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
      const fixtureCode =
        typeof req.body?.fixtureCode === 'string' ? req.body.fixtureCode.trim() : '';
      const outcome = req.body?.outcome as MatchResultOutcome;
      const verificationStatus = req.body?.verificationStatus as ResultVerificationStatus;
      const rejectionReason =
        typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason : null;

      if (
        !tournamentId ||
        !/^FIX-[A-D]-R[1-3]-M[1-2]$/.test(fixtureCode) ||
        !VALID_OUTCOMES.has(outcome) ||
        !VALID_VERIFICATION_STATUSES.has(verificationStatus)
      ) {
        res.status(400).json({
          error: 'Invalid tournamentId, fixtureCode, outcome, or verificationStatus.',
        });
        return;
      }

      try {
        const result = await verifyAndSaveGroupMatchResult({
          tournamentId,
          fixtureCode,
          outcome,
          verificationStatus,
          rejectionReason,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to save match result.';
        res.status(400).json({ error: message });
      }
    },
  );

  app.post(
    '/api/admin/results/:resultId/review',
    requireArbiterOrAdmin,
    async (req: AuthenticatedRequest, res) => {
      const resultId = String(req.params.resultId || '').trim();
      const verificationStatus = req.body?.verificationStatus;
      const rejectionReason =
        typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason : null;

      if (
        !resultId ||
        (verificationStatus !== 'verified' && verificationStatus !== 'rejected')
      ) {
        res.status(400).json({ error: 'Invalid result review payload.' });
        return;
      }

      try {
        const result = await reviewMatchResultById({
          resultId,
          verificationStatus,
          rejectionReason,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to verify result.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Leaderboard Management (Admin or Arbiter)
  app.post(
    '/api/admin/standings/recalculate',
    requireArbiterOrAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
      if (!tournamentId) {
        res.status(400).json({ error: 'tournamentId is required.' });
        return;
      }

      try {
        const result = await syncStandingsAndKnockoutInDb(
          tournamentId,
          req.adminUser!.id,
        );
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to recalculate standings.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Knockout Management (Admin or Arbiter)
  app.post(
    '/api/admin/knockout/verify',
    requireArbiterOrAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
      const matchCode = req.body?.matchCode as KnockoutMatchId;
      const outcome = req.body?.outcome as MatchResultOutcome;
      const verificationStatus = req.body?.verificationStatus as ResultVerificationStatus;
      const rawPlayoff = req.body?.playoff;

      if (
        !tournamentId ||
        !VALID_KNOCKOUT_CODES.has(matchCode) ||
        !VALID_OUTCOMES.has(outcome) ||
        !VALID_VERIFICATION_STATUSES.has(verificationStatus)
      ) {
        res.status(400).json({
          error: 'Invalid tournamentId, matchCode, outcome, or verificationStatus.',
        });
        return;
      }

      const playoff =
        rawPlayoff &&
        typeof rawPlayoff.format === 'string' &&
        (rawPlayoff.outcome === '1-0' || rawPlayoff.outcome === '0-1')
          ? {
              format: rawPlayoff.format,
              outcome: rawPlayoff.outcome as '1-0' | '0-1',
            }
          : null;

      try {
        const result = await verifyAndSaveKnockoutMatch({
          tournamentId,
          matchCode,
          outcome,
          playoff,
          verificationStatus,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to verify knockout match.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Announcements Management (Admin-only)
  app.post(
    '/api/admin/announcements',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.body?.tournamentId === 'string' ? req.body.tournamentId.trim() : '';
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim() : '';
      const category =
        typeof req.body?.category === 'string' ? req.body.category.trim() : 'Notice';
      const isPinned = Boolean(req.body?.isPinned);
      const isPublished = Boolean(req.body?.isPublished);

      if (!tournamentId || title.length < 3 || summary.length < 3) {
        res.status(400).json({ error: 'Invalid announcement payload.' });
        return;
      }

      try {
        const announcement = await createAnnouncementInDb({
          tournamentId,
          title,
          summary,
          category,
          isPinned,
          isPublished,
          actorId: req.adminUser!.id,
        });
        res.json({ announcement });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to create announcement.';
        res.status(400).json({ error: message });
      }
    },
  );

  app.patch(
    '/api/admin/announcements/:announcementId',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const announcementId = String(req.params.announcementId || '').trim();
      const isPublished =
        typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : undefined;
      const isPinned =
        typeof req.body?.isPinned === 'boolean' ? req.body.isPinned : undefined;

      try {
        const announcement = await updateAnnouncementInDb({
          announcementId,
          isPublished,
          isPinned,
          actorId: req.adminUser!.id,
        });
        res.json({ announcement });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to update announcement.';
        res.status(400).json({ error: message });
      }
    },
  );

  app.delete(
    '/api/admin/announcements/:announcementId',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const announcementId = String(req.params.announcementId || '').trim();
      try {
        const result = await deleteAnnouncementInDb({
          announcementId,
          actorId: req.adminUser!.id,
        });
        res.json(result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Unable to delete announcement.';
        res.status(400).json({ error: message });
      }
    },
  );

  // Audit Logs (Admin or Arbiter)
  app.get(
    '/api/admin/audit-logs',
    requireArbiterOrAdmin,
    async (req: AuthenticatedRequest, res) => {
      const tournamentId =
        typeof req.query.tournamentId === 'string' ? req.query.tournamentId.trim() : undefined;
      const limit = Number(req.query.limit || 50);

      try {
        const logs = await fetchAuditLogsFromDb(
          tournamentId,
          Number.isFinite(limit) ? limit : 50,
        );
        res.json({ logs });
      } catch (error) {
        console.error('Error reading audit logs:', error);
        res.status(500).json({ error: 'Unable to load audit logs.' });
      }
    },
  );

  if (!options.skipViteMiddleware) {
    if (!IS_PROD) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        app.use(express.static(distDir));
        app.get('*', (_req, res) => {
          res.sendFile(path.join(distDir, 'index.html'));
        });
      }
    }
  }

  return app;
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  createApp()
    .then((app) => {
      app.listen(PORT, HOST, () => {
        console.log(`QUAD AI Chess server listening on http://${HOST}:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
