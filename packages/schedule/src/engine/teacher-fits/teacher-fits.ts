import type { Gender } from '@ab/catalog';
import type { ChosenBy } from './teacher-fits.schemas';
import type { TeacherMatch } from './teacher-fits.types';

export const isManForGirl = (teacher: Gender | null, student: Gender | null): boolean =>
  teacher === 'male' && student === 'female';

/** What the app chooses by itself is always strict, whatever the setting says. */
const MAN_FOR_GIRL: Readonly<Record<ChosenBy, (match: TeacherMatch) => boolean>> = {
  person: ({ ruleOn, isHers }) => !ruleOn || isHers,
  itself: () => false,
};

/** Whether this teacher may be given to this student. */
export const teacherFits = (match: TeacherMatch): boolean =>
  !isManForGirl(match.teacher, match.student) || MAN_FOR_GIRL[match.chosenBy](match);
