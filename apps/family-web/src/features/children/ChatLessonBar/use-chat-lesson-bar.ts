import {
  chatLessonState,
  lessonWindowQueryOptions,
  runningLessonQueryOptions,
} from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, useNow } from '@ab/web-kit';
import type { Props } from './ChatLessonBar.types';

/** The banner's elapsed time and the button's opening tick with the screen (a UI timer only). */
const TICK_MS = 1_000;

/**
 * The family chat's lesson state (docs/72 Part 7 items 3 and 4). lesson_started / lesson_ended
 * cards arriving over Realtime refresh both reads (cardQueryKeys): no polling here.
 */
export function useChatLessonBar({ student }: Props) {
  const ref = { audience: 'portal', studentId: student.id } as const;
  const now = useNow(TICK_MS);
  const running = useQuery(runningLessonQueryOptions(call, ref)).data;
  const window = useQuery(lessonWindowQueryOptions(call, ref)).data;
  return { ...chatLessonState({ running, window, now }), tz: student.tz };
}
