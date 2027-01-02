import { z } from 'zod';
import { portalMeetingRefSchema } from '../../people/students';
import type { MeetingLink, MeetingInviteLink } from './meeting-link.types';

/** A meeting invitation's personal token: 32 random bytes as base64url. */
export const meetingLinkToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

const SHAPE = /^(?:https:\/\/[^/?#]+)?\/join\/([^/?#]+)\/?(?:\?([^#]*))?(?:#.*)?$/;

/** The link a family's student invitee gets, under the family host. */
export const meetingLinkPath = ({ token, meetingId, studentId }: MeetingInviteLink): string =>
  `/join/${token}?m=${meetingId}&s=${studentId}`;

/** One query value as it stands: a uuid needs no unescaping, so an escaped one is no id. */
const valueOf = (query: string, name: string): string | undefined =>
  query
    .split('&')
    .find((pair) => pair.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/**
 * The one reader of that shape, from a URL or a path: null when it is no meeting link, as a
 * lesson's /join/<uuid>. `ref` is null when the ids are missing or bad: only the web can open it.
 */
export function meetingLinkOf(url: string): MeetingLink | null {
  const [, segment, query = ''] = SHAPE.exec(url) ?? [];
  const token = meetingLinkToken.safeParse(segment);
  if (!token.success) return null;
  const ids = { meetingId: valueOf(query, 'm'), studentId: valueOf(query, 's') };
  return { token: token.data, ref: portalMeetingRefSchema.safeParse(ids).data ?? null };
}

/**
 * A staff member's own way into a meeting, under the api host, whose /join/ the staff app claims.
 * The mark gives it a join token's shape: an installed app that knows no meetings then asks
 * teacherJoinRoutes.target about it and is sent to the meeting's web page.
 */
const STAFF_MARK = '.meeting';

export const staffMeetingLinkPath = (token: string): string => `/join/${token}${STAFF_MARK}`;

/** The meeting's token in that link's last segment; null for a lesson's join token. */
export function staffMeetingTokenOf(segment: string): string | null {
  if (!segment.endsWith(STAFF_MARK)) return null;
  return meetingLinkToken.safeParse(segment.slice(0, -STAFF_MARK.length)).data ?? null;
}
