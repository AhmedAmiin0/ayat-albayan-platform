import type { JoinRole } from '@ab/schedule';

/** How a family login takes part in a lesson room: the student as a guest, a guardian watching. */
export type FamilyJoinRole = Extract<JoinRole, 'guest' | 'guardian'>;
