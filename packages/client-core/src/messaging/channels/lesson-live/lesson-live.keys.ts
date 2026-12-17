import { channelLessonRoutes as routes } from '@ab/shared';
import type { LessonChatRef } from './lesson-live.types';

const WINDOW = { teacher: routes.teacherWindow, portal: routes.portalWindow } as const;
const RUNNING = { teacher: routes.teacherRunning, portal: routes.portalRunning } as const;

/** A chat's lesson reads, keyed by their routes' own keys (one source with the requests). */
export const lessonLiveKeys = {
  window: (ref: LessonChatRef): unknown[] => WINDOW[ref.audience].key.of({ id: ref.studentId }),
  running: (ref: LessonChatRef): unknown[] => RUNNING[ref.audience].key.of({ id: ref.studentId }),
  teacherRunning: (): unknown[] => routes.teacherRunningAll.key.of({}),
  /** Every chat's window, both sides. */
  windows: (): (readonly string[])[] => [routes.teacherWindow.key.all, routes.portalWindow.key.all],
  /** Every running-lesson read, the teacher's list included. */
  runnings: (): (readonly string[])[] => [
    routes.teacherRunning.key.all,
    routes.portalRunning.key.all,
    routes.teacherRunningAll.key.all,
  ],
};
