import type { PortalRunningMeeting, RunningMeeting } from '@ab/shared';
import type { MeetingBarInput, MeetingBarLines } from './meeting-bar.types';

const inWindow = (m: RunningMeeting, now: number): boolean =>
  now >= Date.parse(m.opens_at) && now <= Date.parse(m.closes_at);

const titleOf = (m: RunningMeeting, now: number, p: MeetingBarInput): string =>
  m.starts_at !== null && now < Date.parse(m.starts_at)
    ? p.words.startsAt.replace('{time}', p.timeText(m.starts_at))
    : p.words.open;

/**
 * The meeting bar's words, or null outside the meeting's window. «Now» is the server's at the read
 * plus the time shown since, so the bar comes at opens_at and goes at closes_at by itself.
 */
export function meetingBar(p: MeetingBarInput): MeetingBarLines | null {
  const meeting = p.read?.running;
  if (!p.read || !meeting) return null;
  const now = Date.parse(p.read.server_now) + p.elapsedMs;
  if (!inWindow(meeting, now)) return null;
  const title = titleOf(meeting, now, p);
  return {
    ...{ meetingId: meeting.id, title, meta: meeting.title, label: `${title}، ${meeting.title}` },
    ...(p.busy
      ? { action: p.words.joining, actionLabel: p.words.joining }
      : { action: p.words.join, actionLabel: p.words.joinLabel }),
  };
}

const SAMPLE: PortalRunningMeeting = {
  running: {
    id: 'c1111111-1111-4111-8111-111111111111',
    title: 'اجتماع متابعة',
    starts_at: '2026-12-18T14:00:00.000Z',
    planned_end_at: '2026-12-18T15:00:00.000Z',
    opens_at: '2026-12-18T13:45:00.000Z',
    closes_at: '2026-12-18T17:00:00.000Z',
  },
  server_now: '2026-12-18T14:05:00.000Z',
};

/** The bar's two readings, for the showcases. */
export const RUNNING_MEETING_SAMPLES: Readonly<Record<'open' | 'early', PortalRunningMeeting>> = {
  open: SAMPLE,
  early: { ...SAMPLE, server_now: '2026-12-18T13:50:00.000Z' },
};
