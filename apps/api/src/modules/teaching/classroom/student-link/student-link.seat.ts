import { roomNameOfStudent } from '@ab/schedule';
import { ar } from '@/common/infra/i18n/server-text';
import type { RoomPerson } from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';
import type { Principal } from '@/modules/teaching/classroom/moderation/moderation.repo';
import type { PortalLessonInput } from './student-link.flags';
import type { FamilySeat, GuardianSeat } from './student-link.types';

const NAME_MAX = 30;

export const isGuardianSeat = (seat: FamilySeat): seat is GuardianSeat => seat.role === 'guardian';

/** A guardian login watches as the student's guardian (docs/73), so the room labels them so. */
export const guardianName = (studentName: string): string =>
  ar.classroom.guardianOf.replace('{name}', roomNameOfStudent(studentName)).slice(0, NAME_MAX);

/**
 * The guardian's own login is their principal: a removal blocks that login only, never the
 * student's lesson link.
 */
export const guardianPrincipal = (seat: GuardianSeat): Principal => ({ userId: seat.profileId });

/** The family portal's join: the guardian by login, anyone else as the student's guest. */
export const seatOf = (input: { role?: FamilySeat['role']; profileId: string }): FamilySeat =>
  input.role === 'guardian' ? { role: 'guardian', profileId: input.profileId } : { role: 'guest' };

/**
 * Who of the family asks to come back after the end (docs/72 Part 7 item 3): the viewer's own
 * login (a guardian seated by it) or the student, by any link of theirs. The portal join, the
 * join target and the chat banner all ask with it, so none offers what another refuses.
 */
export const familyWho = (
  ids: Pick<PortalLessonInput, 'profileId' | 'studentId'>,
): RoomPerson => ({ user_id: ids.profileId, student_id: ids.studentId });
