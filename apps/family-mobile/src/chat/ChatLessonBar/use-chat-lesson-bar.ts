import { chatLessonState } from '@ab/client-core';
import { useNow } from '@ab/mobile-kit';
import { useChatLesson, useFamilyClock } from '@/portal';
import type { ChatLessonBarProps } from './ChatLessonBar.types';

/** The banner's elapsed time and the button's opening tick with the screen (a UI timer only). */
const TICK_MS = 1_000;

/** Lesson cards arriving over Realtime refresh both reads (cardQueryKeys): no polling here. */
export function useChatLessonBar({ studentId }: ChatLessonBarProps) {
  const now = useNow(TICK_MS);
  const { running, window } = useChatLesson(studentId);
  const state = chatLessonState({ running: running.data, window: window.data, now });
  return { ...state, clock: useFamilyClock() };
}
