import { t } from '@ab/mobile-kit';
import type { JoinLinkResult } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';
import { lessonClock } from '@/today/lib/lesson-text';

/** The line for a refused join: the API's `code` in words (the room's own wording). */
export { classroomError as joinError } from '@ab/mobile-kit/room';

/** On the viewer's clock tz, like the row's own time. */
export const opensAtLine = (opensAt: string, cycle: ClockCycle, tz: string): string =>
  t.classroom.opensAt.replace('{time}', lessonClock(opensAt, tz, cycle));

/** Queued (the sending gate is closed) is not «sent»; a replay says so. */
export const sentNote = (r: JoinLinkResult): string => {
  if (r.message_status === 'queued') return t.inbox.messagingOff;
  return r.replayed ? t.classroom.linkResent : t.classroom.linkSent;
};
