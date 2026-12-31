import { meetingBar, runningMeetingQueryOptions } from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useClock } from '@ab/web-kit/lib/clock';
import { call } from '@ab/web-kit/lib/http/api/api';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useElapsedSince } from '@ab/web-kit/lib/time/use-elapsed-since';
import { joiningShown, refusalBeside } from './running-meeting-bar.helpers';
import type { RunningMeetingBarProps, RunningMeetingBarView } from './RunningMeetingBar.types';

/** Read once and refreshed by the saved invite card over Realtime, never polled. */
export function useRunningMeetingBar(p: RunningMeetingBarProps): RunningMeetingBarView {
  const clock = useClock();
  const read = useQuery(runningMeetingQueryOptions(call, p.studentId));
  const elapsedMs = useElapsedSince(read.dataUpdatedAt);
  const timeText = (iso: string) => clockOf(new Date(iso), { tz: p.tz, ...clock });
  const busy = joiningShown(p, read.data?.running?.id);
  const bar = meetingBar({ read: read.data, elapsedMs, words: t.meetingLive, timeText, busy });
  const open = bar && { meetingId: bar.meetingId, readAtMs: read.dataUpdatedAt };
  return { bar, busy, error: refusalBeside(p, open) };
}
