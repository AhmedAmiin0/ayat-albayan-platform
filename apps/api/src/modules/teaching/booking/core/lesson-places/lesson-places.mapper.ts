import type { PlacedStudentView } from '@ab/schedule';
import type { PlaceLesson } from './lesson-places.types';

/** One lesson_students or schedule_rule_students row with its student. */
interface PlaceRow {
  student_id: string;
  counted: boolean;
  student: { name: string; code: string | null } | null;
}

type Kept = 'id' | 'rule_id' | 'teacher_id' | 'starts_at' | 'meeting_link';
interface LessonRow extends Pick<PlaceLesson, Kept> {
  lesson_students: { student_id: string }[];
  rule: { status: string; package: string | null; sub: { student_id: string } | null } | null;
}

const NO_RULE = { status: null, package: null, sub: null };

export function toPlaceLesson(row: LessonRow): PlaceLesson {
  const { rule, lesson_students: on, ...lesson } = row;
  const { status, sub, package: pkg } = rule ?? NO_RULE;
  return {
    ...lesson,
    running: status === 'active',
    paused: status === 'paused',
    owner_id: sub?.student_id ?? null,
    package: pkg,
    student_ids: on.map((s) => s.student_id),
  };
}

const viewOf = (row: PlaceRow, on_lesson: boolean): PlacedStudentView => ({
  ...{ id: row.student_id, name: row.student?.name ?? '', code: row.student?.code ?? null },
  ...{ counted: row.counted, on_lesson },
});

/** The students of the lesson, then those who stand on its weekly rule alone. */
export function toPlacedStudents(
  onLesson: readonly PlaceRow[],
  onRule: readonly PlaceRow[],
): PlacedStudentView[] {
  const ids = new Set(onLesson.map((row) => row.student_id));
  return [
    ...onLesson.map((row) => viewOf(row, true)),
    ...onRule.filter((row) => !ids.has(row.student_id)).map((row) => viewOf(row, false)),
  ];
}
