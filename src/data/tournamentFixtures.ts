import { TOURNAMENT_CONFIG } from '../config/tournamentConfig';
import { DEMO_SIXTEEN_SLOTS } from './demoPlayers';
import {
  generateGroupStageFixtures,
  validateGroupStageFixtures,
} from '../engine/fixtureGenerator';
import type { GroupFixture } from '../types/fixture';

export const GROUP_STAGE_FIXTURES: GroupFixture[] = generateGroupStageFixtures({
  slots: DEMO_SIXTEEN_SLOTS,
  baseStartDateIso: TOURNAMENT_CONFIG.startDateIso,
});

export const GROUP_STAGE_VALIDATION = validateGroupStageFixtures(
  GROUP_STAGE_FIXTURES,
  DEMO_SIXTEEN_SLOTS,
);

export function findFixtureById(fixtureId: string | undefined): GroupFixture | null {
  if (!fixtureId) return null;
  return GROUP_STAGE_FIXTURES.find((item) => item.id === fixtureId) ?? null;
}
