import { lessonWindowQueryOptions } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import type { ChatRingProps, ChatRingView } from './ChatRing.types';

/** The same window read as the chat's call button, so the two never disagree. */
export function useChatRing({ studentId }: ChatRingProps): ChatRingView {
  const read = useQuery(lessonWindowQueryOptions(call, { audience: 'portal', studentId }));
  const next = read.data?.next;
  return { lessonId: next?.state === 'open' ? next.lesson_id : null };
}
