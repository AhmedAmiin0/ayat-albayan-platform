import {
  meetingBar,
  runningMeetingQueryOptions,
  useRoomHeld,
  useThreadLive,
} from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { call } from '../../../lib/http/api';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';
import { useElapsedSince } from '../../../lib/time/use-elapsed-since';
import { useScreenFocused } from '../../../ui/connecting/use-screen-focus';
import type { RunningMeetingBarProps, RunningMeetingBarView } from './RunningMeetingBar.types';

/**
 * Read again each time the chat is back on screen, so a meeting that ended while its room was open
 * is gone when the room closes, and on a slow poll while the chat's socket is not joined. Over a
 * room open on this phone the bar offers no second one.
 */
export function useRunningMeetingBar(p: RunningMeetingBarProps): RunningMeetingBarView {
  const cycle = useClockCycle();
  const held = useRoomHeld();
  const live = useThreadLive({ audience: 'portal', studentId: p.studentId });
  const read = useQuery({
    ...runningMeetingQueryOptions(call, p.studentId, { live }),
    subscribed: useScreenFocused(),
  });
  const elapsedMs = useElapsedSince(read.dataUpdatedAt);
  const timeText = (iso: string) => clockOf(new Date(iso), { tz: p.tz, locale, cycle });
  const { busy } = p;
  const bar = meetingBar({ read: read.data, elapsedMs, words: t.meetingLive, timeText, busy });
  return { bar: held ? null : bar };
}
