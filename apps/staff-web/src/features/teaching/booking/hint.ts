import type { BookingTeacherOption } from '@ab/schedule';
import type { BookSearch } from './api';
import type { BookingKind } from './draft/contract';
import { withPicks } from './draft/draft.days';
import type { BookingDraft } from './draft/draft';

/** A free gap clicked on the calendar: preselect this teacher, then this first lesson. */
export interface BookHint {
  teacherId: string;
  startsAt: string | null;
  /** The previous course's picks, brought with the hinted teacher (over startsAt). */
  picks?: readonly string[];
}

export function bookHint(search: BookSearch): BookHint | null {
  return search.teacherId
    ? { teacherId: search.teacherId, startsAt: search.startsAt ?? null }
    : null;
}

type TeacherChange = Partial<Pick<BookingDraft, 'program' | 'genderPref'>> & {
  teacher?: BookingTeacherOption | null;
};

/** A start never carries over to another teacher; the hinted teacher brings its start or picks. */
export function teacherPatch(
  draft: BookingDraft,
  change: TeacherChange,
  hint: BookHint | null,
): Partial<BookingDraft> {
  if (keepsTeacher(draft, change)) return change;
  return { ...change, ...startFor(change, hint) };
}

const keepsTeacher = (draft: BookingDraft, change: TeacherChange): boolean =>
  change.teacher === undefined || change.teacher?.id === draft.teacher?.id;

const startFor = (
  change: TeacherChange,
  hint: BookHint | null,
): Pick<BookingDraft, 'startsAt' | 'extra'> =>
  hint !== null && change.teacher?.id === hint.teacherId
    ? hintedPicks(hint)
    : { startsAt: null, extra: [] };

/** The hinted picks (a renewal), else the hinted start alone. */
const hintedPicks = (hint: BookHint): Pick<BookingDraft, 'startsAt' | 'extra'> =>
  hint.picks && hint.picks.length > 0
    ? withPicks(hint.picks)
    : { startsAt: hint.startsAt, extra: [] };

/**
 * Picking a student in the wizard reopens /admin/book for them: the free gap's teacher and start
 * ride along (an unrelated lead or package never does), so step 2 still has the gap's teacher.
 */
export function searchForStudent(
  prev: BookSearch,
  studentId: string,
  kind?: BookingKind,
): BookSearch {
  return {
    studentId,
    ...(prev.teacherId && { teacherId: prev.teacherId }),
    ...(prev.startsAt && { startsAt: prev.startsAt }),
    ...(kind && kind !== 'package' && { kind }),
  };
}
