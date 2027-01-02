import type { VisitRow } from '@/modules/teaching/lessons/auto-held/seat';

/** One person who came into the lesson's room and is gone since it ended. */
export const aVisit = (lesson_id: string, over: Partial<VisitRow> = {}): VisitRow => ({
  lesson_id,
  role: 'guest',
  entered_at: '2026-11-04T09:00:00Z',
  left_at: '2026-11-04T10:00:00Z',
  link: { student_id: 'kid', sent_for_student_id: null },
  ...over,
});

/** The teacher and one child came into the room. */
export const bothIn = (lesson_id: string): VisitRow[] => [
  aVisit(lesson_id, { role: 'teacher', link: null }),
  aVisit(lesson_id),
];
