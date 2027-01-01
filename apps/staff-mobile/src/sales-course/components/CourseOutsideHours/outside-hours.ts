import type { Conflict } from '@ab/schedule';

const isHours = (c: Conflict): boolean => c.kind === 'outside_availability';

/** Every clash is the teacher's hours only: a confirmed outsideHours flag books it (R-SCH-04). */
export const onlyOutsideHours = (conflicts: readonly Conflict[]): boolean =>
  conflicts.length > 0 && conflicts.every(isHours);
