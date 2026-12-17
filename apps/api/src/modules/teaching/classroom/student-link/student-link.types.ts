import type { JoinRole } from '@ab/schedule';

/** How a family login takes part in a lesson room: the student as a guest, a guardian watching. */
export type FamilyJoinRole = Extract<JoinRole, 'guest' | 'guardian'>;

export interface GuardianSeat {
  role: 'guardian';
  /** The guardian's login, their own principal in the room. */
  profileId: string;
}

/** Who takes the family's place in the room: the student (guest) or a guardian login. */
export type FamilySeat = { role: 'guest' } | GuardianSeat;
