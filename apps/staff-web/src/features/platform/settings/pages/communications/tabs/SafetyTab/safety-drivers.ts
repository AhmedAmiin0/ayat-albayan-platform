import type { IntegrationGroup } from '@ab/catalog';
import { z } from 'zod';
import {
  EVOLUTION_GROUPS,
  KAPSO_GROUPS,
  SAFETY_GUARD_GROUPS,
  WACRM_GROUPS,
} from '@/features/platform/integrations';

export const SAFETY_DRIVERS = ['guard', 'kapso', 'wacrm', 'evolution'] as const;
export const safetyDriverSchema = z.enum(SAFETY_DRIVERS);
export type SafetyDriver = z.infer<typeof safetyDriverSchema>;

const groupsSchema = z.custom<readonly IntegrationGroup[]>();

export const DRIVER_GROUPS = z.record(safetyDriverSchema, groupsSchema).readonly().decode({
  guard: SAFETY_GUARD_GROUPS,
  kapso: KAPSO_GROUPS,
  wacrm: WACRM_GROUPS,
  evolution: EVOLUTION_GROUPS,
});
