import {
  channelLessonRoutes as routes,
  type ChannelLessonWindow,
  type ChannelRunningLesson,
  type TeacherRunningLessons,
} from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { LessonChatRef, LessonLiveQuery } from './lesson-live.types';

/** Lesson card events refresh these reads; the stale time only covers a missed event. */
export const LESSON_LIVE_STALE_MS = 30_000;

const WINDOW = {
  teacher: (call: Call, id: string) => routeQuery(call, routes.teacherWindow, { id }),
  portal: (call: Call, id: string) => routeQuery(call, routes.portalWindow, { id }),
};
const RUNNING = {
  teacher: (call: Call, id: string) => routeQuery(call, routes.teacherRunning, { id }),
  portal: (call: Call, id: string) => routeQuery(call, routes.portalRunning, { id }),
};

/** The chat's next call window (the call button). */
export const lessonWindowQueryOptions = (
  call: Call,
  ref: LessonChatRef,
): LessonLiveQuery<ChannelLessonWindow> => ({
  ...WINDOW[ref.audience](call, ref.studentId),
  staleTime: LESSON_LIVE_STALE_MS,
});

/** The chat's running lesson (the pinned banner). */
export const runningLessonQueryOptions = (
  call: Call,
  ref: LessonChatRef,
): LessonLiveQuery<ChannelRunningLesson> => ({
  ...RUNNING[ref.audience](call, ref.studentId),
  staleTime: LESSON_LIVE_STALE_MS,
});

/** Every running lesson of the signed-in teacher (the chat list pill and top bar). */
export const teacherRunningLessonsQueryOptions = (
  call: Call,
): LessonLiveQuery<TeacherRunningLessons> => ({
  ...routeQuery(call, routes.teacherRunningAll, {}),
  staleTime: LESSON_LIVE_STALE_MS,
});
