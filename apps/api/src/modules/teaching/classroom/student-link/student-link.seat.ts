import { roomNameOfStudent } from '@ab/schedule';
import { ar } from '@/common/infra/i18n/server-text';
import type { Principal } from '@/modules/teaching/classroom/moderation/moderation.repo';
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
