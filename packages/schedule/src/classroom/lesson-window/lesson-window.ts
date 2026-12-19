import { joinWindow, type JoinWindowConfig } from '../join-window/join-window';
import type { JoinWindow } from '../join-window/join-window.schemas';
import type { WindowTimes } from './lesson-window.types';

/**
 * Teacher↔student calls, room joins and the family join link (docs/72 Part 7 item 3, docs/71
 * Part 3): from 15 minutes before the start to the end, decided on the server's clock.
 */
export const LESSON_WINDOW: JoinWindowConfig = { opensBeforeMin: 15, closesAfterMin: 0 };

export const lessonWindow = (lesson: WindowTimes, now: Date): JoinWindow =>
  joinWindow(lesson, now, LESSON_WINDOW);

export const isInsideLessonWindow = (lesson: WindowTimes, now: Date): boolean =>
  lessonWindow(lesson, now).state === 'open';

/** The lesson whose window is open now, else the next one to open; null when none is ahead. */
export function nextWindowLesson<T extends WindowTimes>(
  lessons: readonly T[],
  now: Date,
): T | null {
  const ahead = lessons
    .filter((l) => lessonWindow(l, now).state !== 'closed')
    .slice().sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  return ahead[0] ?? null;
}
