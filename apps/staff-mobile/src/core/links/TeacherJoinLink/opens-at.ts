import type { TeacherJoinTarget } from '@ab/shared';

/** When our own room opens, for a lesson's link pressed before it has; null otherwise. */
export const opensAtOf = (target: TeacherJoinTarget | undefined): string | null =>
  target?.where === 'external' ? (target.opens_at ?? null) : null;
