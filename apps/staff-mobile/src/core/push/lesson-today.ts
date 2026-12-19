import type { PushKind } from '@ab/catalog';

type LessonTodayKind = Extract<
  PushKind,
  'lesson_attend_ask' | 'lesson_attend_ring' | 'lesson_call' | 'lesson_call_missed'
>;

/**
 * The pushes about a lesson happening now open each tree's Today, where the lesson card confirms,
 * cancels or joins the room (docs/76 §5, docs/79 §3).
 */
export const lessonTodayRoutes = <R>(route: R): Record<LessonTodayKind, R> => ({
  lesson_attend_ask: route,
  lesson_attend_ring: route,
  lesson_call: route,
  lesson_call_missed: route,
});
