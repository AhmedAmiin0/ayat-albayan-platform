import type { PortalRunningMeeting } from '@ab/shared';

/** The bar's words (meetingLive of ar.json / en.json). */
interface MeetingBarWords {
  /** From the start on: the meeting is open, never that somebody is inside. */
  open: string;
  /** «{time}»: the start, before it. */
  startsAt: string;
  join: string;
  /** The button's spoken name: a lesson bar beside it says «join» too. */
  joinLabel: string;
  /** The button while a join is on its way. */
  joining: string;
}

export interface MeetingBarInput {
  read: PortalRunningMeeting | undefined;
  /** A join on its way. */
  busy?: boolean | undefined;
  /** UI time on screen since the read arrived, added to its server_now. */
  elapsedMs: number;
  words: MeetingBarWords;
  /** An instant in the viewer's zone (packages/time formatters in each kit). */
  timeText: (iso: string) => string;
}

export interface MeetingBarLines {
  meetingId: string;
  title: string;
  /** The meeting's own title. */
  meta: string;
  /** The words read as one line. */
  label: string;
  action: string;
  actionLabel: string;
}

/** The bar in a child's chat, the same on web and phone (docs/81 §3). */
export interface RunningMeetingBarProps {
  studentId: string;
  /** The viewer's zone: the start reads in it. */
  tz: string;
  onJoin: (meetingId: string) => void;
  busy?: boolean | undefined;
  /** Why the last join was refused, in words; it outlives a bar the refusal removed. */
  error?: string | null | undefined;
}
