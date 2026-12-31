import { z } from 'zod';
import { portalMeetingRefSchema } from '../../people/students/family';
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
