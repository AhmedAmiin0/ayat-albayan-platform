import { countsOnPackage } from '@ab/schedule';
import { RULE_MARK } from '@/common/db/on-package';

const TEACHER = 'teacher:teachers(display_name_ar, display_name_en)' as const;
const LESSON = `starts_at, ${TEACHER}, lesson_students(student_id), ${RULE_MARK}` as const;
const FILE = 'id, lesson_id, file_path, started_at, ended_at, size_bytes' as const;
export const RECORDED = `${FILE}, lessons!inner(${LESSON})` as const;

interface RecordedLesson {
  lesson_students: readonly unknown[];
  rule: { counted_on: string } | null;
}

/** Whose recording a family may play: one child's lesson, and not of a group course. */
export const isPrivate = ({ lesson_students, rule }: RecordedLesson): boolean =>
  countsOnPackage(rule) && lesson_students.length === 1;
