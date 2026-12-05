import type { PortalLesson, PortalStudent } from '@ab/shared';

export interface FamilyLineProps {
  lesson: PortalLesson;
  student: PortalStudent;
  now: Date;
}

/** One quiet line (excused or turned down), the confirmed line, or the pending request. */
export type FamilyLineView =
  | { kind: 'text'; text: string }
  | { kind: 'confirmed' }
  | { kind: 'pending'; line: string };
