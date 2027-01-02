import { z } from 'zod';
import {
  staffMeetingBy,
  staffMeetingKeySchema,
  type StaffMeetingLink,
} from './meeting-link.schemas';

/**
 * A staff member's own way into a meeting, under the api host, whose /join/ the staff app claims.
 * The mark gives it a join token's shape: an installed app that knows no meetings then asks
 * teacherJoinRoutes.target about it and is sent to the meeting's web page.
 */
const MARK = '.meeting';

/** `key`: the meeting's id, or an invitee's personal token (StaffMeetingLink). */
export const staffMeetingLinkPath = (key: string): string => `/join/${key}${MARK}`;

/** The meeting that link's last segment names; null for a lesson's join token. */
export function staffMeetingOf(segment: string): StaffMeetingLink | null {
  const key = segment.endsWith(MARK) ? segment.slice(0, -MARK.length) : '';
  return staffMeetingKeySchema.safeParse(key).data ?? null;
}

/** The staff web's room behind its sign-in, and the meeting's page for guests. */
const PAGE = z
  .record(staffMeetingBy, z.string())
  .readonly()
  .decode({ id: '/meeting/', token: '/m/' });

/** The meeting's page on the staff web's origin. */
export const staffMeetingPage = ({ by, key }: StaffMeetingLink): string => `${PAGE[by]}${key}`;
