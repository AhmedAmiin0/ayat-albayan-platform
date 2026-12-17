import {
  lessonBarView,
  lessonWindowQueryOptions,
  runningLessonQueryOptions,
  type ChannelLessonBarProps,
  type ChannelLessonBarView,
} from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/web-kit/lib/http/api/api';
import { useElapsedSince } from '@ab/web-kit/lib/time/use-elapsed-since';

/**
 * The chat's running lesson and lesson window, each read once and refreshed by the lesson cards
 * over Realtime (useChannelLive), never polled; the UI timer only moves their server «now».
 */
export function useChannelLessonBar({ refs }: ChannelLessonBarProps): ChannelLessonBarView {
  const running = useQuery(runningLessonQueryOptions(call, refs));
  const window = useQuery(lessonWindowQueryOptions(call, refs));
  const runningMs = useElapsedSince(running.dataUpdatedAt);
  const windowMs = useElapsedSince(window.dataUpdatedAt);
  return lessonBarView({ running: running.data, window: window.data, runningMs, windowMs });
}
