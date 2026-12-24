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
    status: row.status,
    starts_at: new Date(row.starts_at),
    ends_at: new Date(row.ends_at),
    students: row.lesson_students.map(({ student }) => student),
    asked_time: row.proposals.find(isFamilyAsking)?.proposed_starts_at ?? null,
  };
}
