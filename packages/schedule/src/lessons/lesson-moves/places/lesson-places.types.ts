import type { LessonView } from '../../lesson-view';

/** What the rules of a place read of a lesson. */
export type PlacedLesson = Pick<
  LessonView,
  'starts_at' | 'ends_at' | 'status' | 'rule_id' | 'trial' | 'makeup' | 'instant'
> & { teacher: Pick<LessonView['teacher'], 'id'>; students: readonly PlacedStudent[] };
type PlacedStudent = Pick<LessonView['students'][number], 'id' | 'attendance' | 'report'>;
