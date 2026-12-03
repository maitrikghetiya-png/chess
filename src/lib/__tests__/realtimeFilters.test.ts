import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO_SIXTEEN_SLOTS } from '../../data/demoPlayers.ts';
import { SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS } from '../../data/tournamentResults.ts';
import { generateGroupStageFixtures } from '../../engine/fixtureGenerator.ts';
import { buildKnockoutBracket } from '../../engine/knockoutEngine.ts';
import { calculateTournamentStandings } from '../../engine/scoringEngine.ts';
import { classifyPublishedRealtimeEvent } from '../realtimeFilters.ts';
import { isValidSupabaseKey, normalizeSupabaseUrl } from '../supabaseUrl.ts';

test('ignores unverified and rejected match_results events so drafts never publish publicly', () => {
  const unverifiedDecision = classifyPublishedRealtimeEvent('match_results', {
    eventType: 'INSERT',
    new: {
      id: 'res-1',
      outcome: '1-0',
      verification_status: 'unverified',
    },
  });
  assert.equal(unverifiedDecision.shouldRefresh, false);

  const rejectedDecision = classifyPublishedRealtimeEvent('match_results', {
    eventType: 'UPDATE',
    old: {
      id: 'res-1',
      verification_status: 'unverified',
    },
    new: {
      id: 'res-1',
      outcome: '1-0',
      verification_status: 'rejected',
    },
  });
  assert.equal(rejectedDecision.shouldRefresh, false);
});

test('triggers public refresh when a match result is verified or a verified result updates', () => {
  const verifiedDecision = classifyPublishedRealtimeEvent('match_results', {
    eventType: 'UPDATE',
    old: { id: 'res-2', verification_status: 'unverified' },
    new: { id: 'res-2', outcome: '0-1', verification_status: 'verified' },
  });
  assert.equal(verifiedDecision.shouldRefresh, true);
  assert.ok(verifiedDecision.reason);

  const directVerifiedInsert = classifyPublishedRealtimeEvent('match_results', {
    eventType: 'INSERT',
    new: { id: 'res-3', outcome: '1/2-1/2', verification_status: 'verified' },
  });
  assert.equal(directVerifiedInsert.shouldRefresh, true);
});

test('ignores draft announcements and unverified knockout outcome payloads', () => {
  const draftAnnouncement = classifyPublishedRealtimeEvent('announcements', {
    eventType: 'INSERT',
    new: { id: 'ann-1', is_published: false, title: 'Internal Draft' },
  });
  assert.equal(draftAnnouncement.shouldRefresh, false);

  const publishedAnnouncement = classifyPublishedRealtimeEvent('announcements', {
    eventType: 'UPDATE',
    old: { id: 'ann-1', is_published: false },
    new: { id: 'ann-1', is_published: true },
  });
  assert.equal(publishedAnnouncement.shouldRefresh, true);

  const unverifiedKnockoutOutcome = classifyPublishedRealtimeEvent('knockout_matches', {
    eventType: 'UPDATE',
    new: {
      match_code: 'QF1',
      outcome: '1-0',
      verification_status: 'unverified',
    },
  });
  assert.equal(unverifiedKnockoutOutcome.shouldRefresh, false);

  const verifiedKnockoutOutcome = classifyPublishedRealtimeEvent('knockout_matches', {
    eventType: 'UPDATE',
    new: {
      match_code: 'QF1',
      outcome: '1-0',
      verification_status: 'verified',
    },
  });
  assert.equal(verifiedKnockoutOutcome.shouldRefresh, true);
});

test('publishing a verified 24th result updates standings, qualification, and knockout bracket while unverified submissions have zero effect', () => {
  const fixtures = generateGroupStageFixtures({ slots: DEMO_SIXTEEN_SLOTS });
  const twentyThreeResults = SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS.slice(0, 23);
  const finalGroupResult = SIMULATION_ALL_GROUPS_QUALIFIED_RESULTS[23];

  const withDraftFinal = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results: [
      ...twentyThreeResults,
      {
        ...finalGroupResult,
        verificationStatus: 'unverified',
      },
    ],
  });
  const bracketWithDraft = buildKnockoutBracket(withDraftFinal, []);
  assert.equal(withDraftFinal.verifiedResultsCount, 23);
  assert.equal(withDraftFinal.unverifiedResultsCount, 1);
  assert.equal(bracketWithDraft.isQualificationReady, false);
  assert.equal(bracketWithDraft.matches.QF4.whitePlayer, null);

  const withVerifiedFinal = calculateTournamentStandings({
    slots: DEMO_SIXTEEN_SLOTS,
    fixtures,
    results: [...twentyThreeResults, finalGroupResult],
  });
  const bracketVerified = buildKnockoutBracket(withVerifiedFinal, []);
  assert.equal(withVerifiedFinal.verifiedResultsCount, 24);
  assert.equal(bracketVerified.isQualificationReady, true);
  assert.equal(bracketVerified.qualifiers.length, 8);
  assert.ok(bracketVerified.matches.QF1.whitePlayer);
  assert.ok(bracketVerified.matches.QF4.blackPlayer);
});

test('normalizes Supabase URLs by stripping accidental /rest/v1 subpaths, trailing slashes, and quotes', () => {
  assert.equal(
    normalizeSupabaseUrl('https://projref.supabase.co/rest/v1/'),
    'https://projref.supabase.co',
  );
  assert.equal(
    normalizeSupabaseUrl(' "https://projref.supabase.co/" '),
    'https://projref.supabase.co',
  );
  assert.equal(normalizeSupabaseUrl('https://your-project-ref.supabase.co'), null);
  assert.equal(
    normalizeSupabaseUrl('https://supabase.com/dashboard/project/projref'),
    null,
  );
  assert.equal(isValidSupabaseKey(' "eyJhbGciOi..." '), 'eyJhbGciOi...');
  assert.equal(isValidSupabaseKey('your-supabase-service-role-key'), null);
});
