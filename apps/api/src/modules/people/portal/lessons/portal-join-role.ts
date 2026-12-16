import type { FamilyJoinRole } from '@/modules/teaching/classroom';

interface JoiningStudent {
  contact_is_self: boolean;
}

/** A guardian watching their child, never an adult student who is their own contact. */
const watchesChild = (loginRole: string | null, student: JoiningStudent): boolean =>
  loginRole === 'guardian' && !student.contact_is_self;

/** docs/73: a guardian login joins the room watch-only; the student takes part as a guest. */
export const portalJoinRole = (loginRole: string | null, student: JoiningStudent): FamilyJoinRole =>
  watchesChild(loginRole, student) ? 'guardian' : 'guest';
