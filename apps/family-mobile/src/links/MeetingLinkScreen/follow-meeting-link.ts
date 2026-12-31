import { withReadDeadline } from '@ab/client-core';
import { queryClient } from '@ab/mobile-kit';
import { backToRunningRoom } from '@ab/mobile-kit/room';
import type { MeetingLink, PortalMeetingRef } from '@ab/shared';
import { Linking } from 'react-native';
import { portal } from '@/links/api';
import { meetingPageUrl } from '@/links/link-path';
import { leaveLink, openLinkedOnce } from '@/links/open-linked';
import type { Known } from '@/links/use-once-known.types';
import { meetingHref, roomsInAppNow } from '@/room';

/** How long the link may wait to learn whose child it names. */
const HOME_READ_MS = 4_000;

/** The student is this login's own; unknown (offline, a slow read) counts as not. */
async function isOwnStudent(studentId: string): Promise<boolean> {
  const query = { ...portal.portalHomeQuery, staleTime: 'static', retry: false } as const;
  const read = withReadDeadline(() => queryClient.query(query), undefined, {
    timeoutMs: HOME_READ_MS,
  });
  const home = await read.catch(() => null);
  return home?.students.some((student) => student.id === studentId) ?? false;
}

/** The meeting, when this phone may open its room; null when it may not. */
async function ownMeeting(ref: PortalMeetingRef | null): Promise<PortalMeetingRef | null> {
  const mine = ref !== null && (await roomsInAppNow()) && (await isOwnStudent(ref.studentId));
  return mine ? ref : null;
}

/** The web page, then off the link, unless the reader left it while the browser opened. */
async function openPage(link: MeetingLink, known: Known): Promise<void> {
  await Linking.openURL(meetingPageUrl(link.token));
  if (known.here()) leaveLink(known.signedIn);
}

/**
 * The meeting's room for this login's own student while rooms are in the app; a running room wins,
 * also one that opened meanwhile. Everyone else, signed out included, gets the meeting's web page
 * at once. Nothing opens for a reader who left while it was decided.
 */
export async function followMeetingLink(link: MeetingLink, known: Known): Promise<void> {
  if (backToRunningRoom()) return;
  const ref = known.signedIn ? await ownMeeting(link.ref) : null;
  if (!known.here() || backToRunningRoom()) return;
  if (ref) {
    openLinkedOnce(meetingHref(ref));
    return;
  }
  await openPage(link, known);
}
