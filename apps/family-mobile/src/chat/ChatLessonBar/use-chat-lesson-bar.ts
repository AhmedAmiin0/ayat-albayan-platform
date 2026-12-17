import { chatLessonState } from '@ab/client-core';
import { useNow } from '@ab/mobile-kit';
import { studentOf, useChatLesson, useFamilyClock, usePortalMe } from '@/portal';
import type { ChatLessonBarProps } from './ChatLessonBar.types';

/** The banner's elapsed time and the button's opening tick with the screen (a UI timer only). */
const TICK_MS = 1_000;

/**
 * Lesson cards arriving over Realtime refresh both reads (cardQueryKeys): no polling here. Times
 * read on the student's clock, as the lesson card does; the phone's until the login is known.
 */
export function useChatLessonBar({ studentId }: ChatLessonBarProps) {
  const now = useNow(TICK_MS);
  const { running, window } = useChatLesson(studentId);
  const viewer = useFamilyClock();
  const student = studentOf(usePortalMe().data, studentId);
  const state = chatLessonState({ running: running.data, window: window.data, now });
  return { ...state, clock: { ...viewer, tz: student?.tz ?? viewer.tz } };
}
