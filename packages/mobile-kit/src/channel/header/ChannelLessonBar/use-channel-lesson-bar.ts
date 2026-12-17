import {
  lessonBarView,
  lessonWindowQueryOptions,
  runningLessonQueryOptions,
  type ChannelLessonBarProps,
  type ChannelLessonBarView,
} from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call } from '../../../lib/http/api';
import { useElapsedSince } from '../../../lib/time/use-elapsed-since';

/** Both reads refresh on the lesson cards over Realtime, never polled (docs/72 Part 7 item 4). */
export function useChannelLessonBar({ refs }: ChannelLessonBarProps): ChannelLessonBarView {
  const reads = [
    useQuery(runningLessonQueryOptions(call, refs)),
    useQuery(lessonWindowQueryOptions(call, refs)),
  ] as const;
  const [running, window] = reads;
  return lessonBarView({
    running: running.data,
    window: window.data,
    runningMs: useElapsedSince(running.dataUpdatedAt),
    windowMs: useElapsedSince(window.dataUpdatedAt),
  });
}
