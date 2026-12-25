import type { JoinRole } from '@ab/schedule';
import type { EngineAware } from '@/modules/teaching/classroom/engines/client-engines.types';
import type { Principal } from '@/modules/teaching/classroom/moderation/moderation.repo';
import type { StudentLesson } from './student-link.repo';

/** How a family login takes part in a lesson room: the student as a guest, a guardian watching. */
export type FamilyJoinRole = Extract<JoinRole, 'guest' | 'guardian'>;

export interface GuardianSeat {
  role: 'guardian';
  /** The guardian's login, their own principal in the room. */
  profileId: string;
}

/** Who takes the family's place in the room: the student (guest) or a guardian login. */
export type FamilySeat = { role: 'guest' } | GuardianSeat;

/** What admitting someone adds to a resolved link: the lesson, the time and who takes the seat. */
export interface AdmitExtra extends EngineAware {
  lesson: StudentLesson;
  now: Date;
  name?: string;
  seat?: FamilySeat;
}

/** The principal a removal finds and the name the room shows. */
export interface Seated {
  principal: Principal;
  shown: string;
}
