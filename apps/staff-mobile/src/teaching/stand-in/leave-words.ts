import { counted } from '@ab/core';
import type { CoverRow } from '@ab/shared';
import { t, type ViewerClock, whenText } from '@ab/mobile-kit';
import { familyTz } from '@/teaching/reschedule/reschedule-body';
import type { Candidate } from './leave-words.types';

const M = t.hr.phone.lessons;

type Students = Pick<CoverRow, 'students'>;

export const studentNames = ({ students, group }: CoverRow): string =>
  group?.name ?? students.map((student) => student.name).join(t.common.listSeparator);

export const leaveLeft = (left: number): string => counted(M.left, left);

/** The answer knows that one of the students was taught, not which one. */
const taughtWords = ({ gender }: Candidate, { students }: Students): string =>
  students.length > 1
    ? M.taughtSome[gender]
    : M.taughtBefore[gender].replace('{student}', students[0]?.name ?? '');

const reasonOf = (teacher: Candidate, row: Students): string | null => {
  const known = teacher.taught_before ? taughtWords(teacher, row) : null;
  return teacher.is_regular ? M.regular : known;
};

const weekOf = ({ lessons_that_week: week }: Candidate): string | null => {
  if (week === undefined) return null;
  return week === 0 ? M.weekNone : counted(M.week, week);
};

/** Why this teacher stands on the list, then how full the week of the lesson is. */
export const teacherFacts = (teacher: Candidate, row: Students): string =>
  [reasonOf(teacher, row), weekOf(teacher), teacher.over_max === true ? M.overMax : null]
    .filter((fact) => fact !== null)
    .join(t.common.listSeparator);

/** Why the list names women only; null when it does not. */
export function girlsNote({ students }: Students): string | null {
  const genders = students.map((student) => student.gender);
  const unknown = genders.includes(null) ? M.genderUnknown : null;
  return genders.includes('female') ? M.womenOnly : unknown;
}

const askedWords = ({ asked_time, lesson }: CoverRow, viewer: ViewerClock): string | null =>
  asked_time && M.asked.replace('{when}', whenText(asked_time, familyTz(lesson), viewer));

/** With no time of the family's to answer, nobody proposed means that nobody fits. */
const standInNote = ({ asked_time, proposed }: CoverRow): string | null => {
  const nobody = proposed === null ? M.nobody : null;
  return asked_time === null ? nobody : M.askedWhy;
};

/** What to know before choosing: the time the family asked for, and why a choice is closed. */
export const lessonNotes = (row: CoverRow, viewer: ViewerClock): string[] =>
  [askedWords(row, viewer), row.started ? M.started : standInNote(row)].filter(
    (note) => note !== null,
  );
