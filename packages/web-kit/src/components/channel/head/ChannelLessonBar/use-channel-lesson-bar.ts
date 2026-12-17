import {
  callButtonState,
  lessonWindowQueryOptions,
  runningLessonQueryOptions,
} from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/web-kit/lib/http/api/api';
import { useElapsedSince } from '@ab/web-kit/lib/time/use-elapsed-since';
import type { ChannelLessonBarProps, ChannelLessonBarView } from './ChannelLessonBar.types';

/**
 * The chat's running lesson and lesson window, each read once and refreshed by the lesson cards
 * over Realtime (useChannelLive), never polled; the UI timer only moves their server «now».
 */
export function useChannelLessonBar({ refs }: ChannelLessonBarProps): ChannelLessonBarView {
  const running = useQuery(runningLessonQueryOptions(call, refs));
  const window = useQuery(lessonWindowQueryOptions(call, refs));
  const runningMs = useElapsedSince(running.dataUpdatedAt);
  const windowMs = useElapsedSince(window.dataUpdatedAt);
  const live = running.data?.running ?? null;
  const at = { serverNow: running.data?.server_now ?? '', elapsedMs: runningMs };
  return {
    running: live ? { lesson: live, at } : null,
    call: callButtonState({ window: window.data, elapsedMs: windowMs }),
  };
}
