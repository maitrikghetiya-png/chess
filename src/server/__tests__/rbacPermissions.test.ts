import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../../../server.ts';
import {
  authorizeProfileForRoles,
  type TokenVerifierDeps,
  type UserProfileRecord,
} from '../authMiddleware.ts';

const MOCK_USERS: Record<string, UserProfileRecord> = {
  'token-admin': {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'chief.admin@quadai.edu',
    full_name: 'Chief Tournament Admin',
    role: 'admin',
    is_active: true,
  },
  'token-arbiter': {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'arbiter@quadai.edu',
    full_name: 'Floor Arbiter',
    role: 'arbiter',
    is_active: true,
  },
  'token-viewer': {
    id: '33333333-3333-4333-8333-333333333333',
    email: 'student.viewer@quadai.edu',
    full_name: 'Student Viewer',
    role: 'viewer',
    is_active: true,
  },
  'token-disabled-admin': {
    id: '44444444-4444-4444-8444-444444444444',
    email: 'former.admin@quadai.edu',
    full_name: 'Disabled Admin',
    role: 'admin',
    is_active: false,
  },
};

const mockVerifierDeps: TokenVerifierDeps = {
  async verifyBearerToken(token: string) {
    return MOCK_USERS[token] ?? null;
  },
};

async function startTestServer() {
  const app = await createApp({
    tokenVerifierDeps: mockVerifierDeps,
    skipViteMiddleware: true,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      ),
  };
}

test('pure RBAC evaluator allows active admin/arbiter per role list and denies viewer or inactive accounts', () => {
  const adminResult = authorizeProfileForRoles(MOCK_USERS['token-admin'], ['admin']);
  assert.equal(adminResult.allowed, true);

  const arbiterOnAdminRoute = authorizeProfileForRoles(MOCK_USERS['token-arbiter'], [
    'admin',
  ]);
  assert.equal(arbiterOnAdminRoute.allowed, false);
  if (!arbiterOnAdminRoute.allowed) {
    assert.equal(arbiterOnAdminRoute.status, 403);
  }

  const arbiterOnOfficiatingRoute = authorizeProfileForRoles(
    MOCK_USERS['token-arbiter'],
    ['admin', 'arbiter'],
  );
  assert.equal(arbiterOnOfficiatingRoute.allowed, true);

  const viewerAttempt = authorizeProfileForRoles(MOCK_USERS['token-viewer'], [
    'admin',
    'arbiter',
  ]);
  assert.equal(viewerAttempt.allowed, false);
  if (!viewerAttempt.allowed) {
    assert.equal(viewerAttempt.status, 403);
  }

  const disabledAttempt = authorizeProfileForRoles(
    MOCK_USERS['token-disabled-admin'],
    ['admin', 'arbiter'],
  );
  assert.equal(disabledAttempt.allowed, false);
  if (!disabledAttempt.allowed) {
    assert.equal(disabledAttempt.status, 403);
  }
});

test('HTTP routes reject unauthenticated, invalid-token, viewer, and disabled-admin callers with 401/403', async () => {
  const srv = await startTestServer();

  try {
    // 1. Public health remains accessible without auth
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);

    // 2. Unauthenticated call -> 401
    const unauthMe = await fetch(`${srv.baseUrl}/api/admin/me`);
    assert.equal(unauthMe.status, 401);

    // 3. Invalid Bearer token -> 401
    const invalidTokenRes = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: 'Bearer forged-token' },
    });
    assert.equal(invalidTokenRes.status, 401);

    // 4. Authorised viewer account attempting admin login verification & mutations -> 403
    const viewerMe = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: 'Bearer token-viewer' },
    });
    assert.equal(viewerMe.status, 403);

    const viewerMutateSettings = await fetch(
      `${srv.baseUrl}/api/admin/tournament/settings`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-viewer',
        },
        body: JSON.stringify({ title: 'Unauthorized Override', status: 'setup' }),
      },
    );
    assert.equal(viewerMutateSettings.status, 403);

    const viewerSubmitResult = await fetch(`${srv.baseUrl}/api/admin/results/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-viewer',
      },
      body: JSON.stringify({
        tournamentId: '11111111-1111-4111-8111-111111111111',
        fixtureCode: 'FIX-A-R1-M1',
        outcome: '1-0',
        verificationStatus: 'verified',
      }),
    });
    assert.equal(viewerSubmitResult.status, 403);

    // 5. Deactivated admin account -> 403
    const disabledAdminRes = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: 'Bearer token-disabled-admin' },
    });
    assert.equal(disabledAdminRes.status, 403);
  } finally {
    await srv.close();
  }
});

test('HTTP routes enforce admin-only structural mutations while permitting arbiters on officiating routes', async () => {
  const srv = await startTestServer();

  try {
    // Authorised admin passes /api/admin/me and reaches validation (400) rather than 401/403 on structural routes
    const adminMe = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: 'Bearer token-admin' },
    });
    assert.equal(adminMe.status, 200);
    const adminPayload = (await adminMe.json()) as {
      profile: { role: string; email: string };
    };
    assert.equal(adminPayload.profile.role, 'admin');

    const adminSettingsValidation = await fetch(
      `${srv.baseUrl}/api/admin/tournament/settings`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-admin',
        },
        body: JSON.stringify({ title: '' }), // empty title triggers 400 after passing admin RBAC
      },
    );
    assert.equal(adminSettingsValidation.status, 400);

    // Arbiter can verify session & access officiating endpoints (reaches payload validation 400, not 403)
    const arbiterMe = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: 'Bearer token-arbiter' },
    });
    assert.equal(arbiterMe.status, 200);

    const arbiterVerifyRoute = await fetch(`${srv.baseUrl}/api/admin/results/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-arbiter',
      },
      body: JSON.stringify({}),
    });
    assert.equal(arbiterVerifyRoute.status, 400);

    // Arbiter is strictly blocked (403) from admin-only structural endpoints (settings, players, groups, fixtures generate, announcements)
    const arbiterSettings = await fetch(
      `${srv.baseUrl}/api/admin/tournament/settings`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token-arbiter',
        },
        body: JSON.stringify({ title: 'Arbiter Attempt', status: 'setup' }),
      },
    );
    assert.equal(arbiterSettings.status, 403);

    const arbiterPlayers = await fetch(`${srv.baseUrl}/api/admin/players`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-arbiter',
      },
      body: JSON.stringify({}),
    });
    assert.equal(arbiterPlayers.status, 403);

    const arbiterAnnouncements = await fetch(`${srv.baseUrl}/api/admin/announcements`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-arbiter',
      },
      body: JSON.stringify({}),
    });
    assert.equal(arbiterAnnouncements.status, 403);
  } finally {
    await srv.close();
  }
});
