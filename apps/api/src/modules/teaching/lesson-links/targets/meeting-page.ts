import { staffMeetingOf, staffMeetingPage, type TeacherJoinTarget } from '@ab/shared';

/** An installed app needs an id beside the address it opens, and never reads it. */
const NO_LESSON = '00000000-0000-0000-0000-000000000000';

/**
 * The web page of a staff member's meeting link (docs/72 Part 6): our own origin and the matched id
 * or token only, so it can lead nowhere else, and that page decides who enters. null: no meeting
 * link, or no web origin.
 */
export function meetingPage(segment: string, origin: string): string | null {
  const meeting = staffMeetingOf(segment);
  return meeting && origin ? `${origin}${staffMeetingPage(meeting)}` : null;
}

/** The same page for a staff app that asks about the link because it knows no meetings. */
export function meetingTarget(segment: string, origin: string): TeacherJoinTarget | null {
  const url = meetingPage(segment, origin);
  return url ? { where: 'external', lesson_id: NO_LESSON, url } : null;
}
