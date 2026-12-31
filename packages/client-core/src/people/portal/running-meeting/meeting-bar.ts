import type { RunningMeeting } from '@ab/shared';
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
