import type { Program } from '@ab/catalog';
import type { StandInRow } from '@ab/schedule';
import type { CoverStudent } from '@ab/shared';
import type { AskedLesson, AskedLessonRow } from './asked-lesson.types';

type Proposal = AskedLessonRow['proposals'][number];

/** Only the family's own request stops a stand-in: the office answers it first. */
const isFamilyAsking = ({ status, requested_by }: Proposal): boolean =>
  status === 'pending' && requested_by === 'family';

export function askedLesson(row: AskedLessonRow): AskedLesson {
  return {
    id: row.id,
    teacher_id: row.teacher_id,
    regular_teacher_id: row.stand_in_for,
    teacher_has_login: row.teacher.profile?.disabled_at === null,
    status: row.status,
    starts_at: new Date(row.starts_at),
    ends_at: new Date(row.ends_at),
    students: row.lesson_students.map(({ student }) => student),
    asked_time: row.proposals.find(isFamilyAsking)?.proposed_starts_at ?? null,
  };
}

export const programsOf = ({ students }: AskedLesson): Program[] => [
  ...new Set(students.map(({ program }) => program)),
];

/** The students as the screens show them: never a phone. */
export const coverStudents = ({ students }: AskedLesson): CoverStudent[] =>
  students.map(({ id, name, gender, guardian_id }) => ({ id, name, gender, guardian_id }));

/** A lesson as the rules of who fits read it. */
export const standInRow = (lesson: AskedLesson): StandInRow => ({
  id: lesson.id,
  teacher_id: lesson.teacher_id,
  regular_teacher_id: lesson.regular_teacher_id,
  programs: programsOf(lesson),
  students: lesson.students,
  hours: [{ starts_at: lesson.starts_at, ends_at: lesson.ends_at }],
});
