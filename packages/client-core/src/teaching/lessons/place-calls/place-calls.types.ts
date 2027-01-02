import type { RouteBody, RouteParams, RouteQuery, RouteResult } from '@ab/core';
import type { lessonPlaceRoutes } from '@ab/schedule';

type Routes = typeof lessonPlaceRoutes;
type Answer<K extends keyof Routes> = Promise<RouteResult<Routes[K]>>;
type Lesson = RouteParams<Routes['add']>;

/** The students of one booked lesson; the app keeps its own query keys. */
export interface LessonPlaceCalls {
  students: (lesson: Lesson, signal?: AbortSignal) => Answer<'students'>;
  preview: (
    lesson: Lesson,
    query: RouteQuery<Routes['preview']>,
    signal?: AbortSignal,
  ) => Answer<'preview'>;
  add: (lesson: Lesson, body: RouteBody<Routes['add']>) => Answer<'add'>;
  remove: (lesson: Lesson, body: RouteBody<Routes['remove']>) => Answer<'remove'>;
}
