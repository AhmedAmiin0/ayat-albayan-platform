import type { StudentProfileView, StudentRef } from '@ab/shared';
import { ltr } from '@ab/mobile-kit';
import { RIYADH_TZ } from '@ab/time';

/** The child with its siblings (the pills) and the family's zone (the day chips). */
export const familyOf = (p: StudentProfileView | undefined) =>
  // docs/34 b: no family yet reads as the academy's zone (a data default, not a display).
  p ? { family: [p, ...p.siblings], tz: p.tz } : { family: [], tz: RIYADH_TZ };

export const childLine = (s: StudentRef | undefined) =>
  s ? [s.name, s.code ? ltr(s.code) : null].filter(Boolean).join(' · ') : undefined;
