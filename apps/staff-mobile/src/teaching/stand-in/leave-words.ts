import { counted } from '@ab/core';
import type { CoverRow } from '@ab/shared';
import { slotDayLabel, t } from '@ab/mobile-kit';
import { familyTz } from '@/teaching/reschedule/reschedule-body';
import type { Candidate } from './leave-words.types';

const M = t.hr.phone.lessons;
const SENTENCE = t.hr.standIn.notice.family.body;

export const studentNames = ({ students, group }: CoverRow): string =>
  group?.name ?? students.map((student) => student.name).join(t.common.listSeparator);

export const leaveLeft = (left: number): string => counted(M.left, left);

const reasonOf = (teacher: Candidate, student: string): string | null => {
  const taught = M.taughtBefore[teacher.gender].replace('{student}', student);
  const known = teacher.taught_before ? taught : null;
  return teacher.is_regular ? M.regular : known;
};

const weekOf = ({ lessons_that_week: week }: Candidate): string | null => {
  if (week === undefined) return null;
  return week === 0 ? M.weekNone : counted(M.week, week);
};

/** Why this teacher stands on the list, then how full the week is. */
export const teacherFacts = (teacher: Candidate, student: string): string =>
  [reasonOf(teacher, student), weekOf(teacher), teacher.over_max === true ? M.overMax : null]
    .filter((fact) => fact !== null)
    .join(t.common.listSeparator);

/** Why the list names women only; null when it does not. */
export function girlsNote({ students }: CoverRow): string | null {
  const genders = students.map((student) => student.gender);
  const unknown = genders.includes(null) ? M.genderUnknown : null;
  return genders.includes('female') ? M.womenOnly : unknown;
}

/** The family's own notice, its day on the family's calendar. */
export const familySentence = (row: CoverRow, teacher: string): string =>
  SENTENCE.replace('{student}', studentNames(row))
    .replace('{day}', slotDayLabel(new Date(row.lesson.starts_at), familyTz(row.lesson)))
    .replace('{teacher}', teacher);
