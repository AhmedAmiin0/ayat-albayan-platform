import { withReadDeadline } from '@ab/client-core';
import { queryClient } from '@ab/mobile-kit';
import { backToRunningRoom } from '@ab/mobile-kit/room';
import type { MeetingLink, PortalMeetingRef } from '@ab/shared';
import { Linking } from 'react-native';
import { portal } from '@/links/api';
import { meetingPageUrl } from '@/links/link-path';
import { leaveLink, openLinked } from '@/links/open-linked';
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

const opensHere = async (ref: PortalMeetingRef): Promise<boolean> =>
  (await roomsInAppNow()) && (await isOwnStudent(ref.studentId));

/**
 * The meeting's room for this login's own student while rooms are in the app; a running room wins.
 * Everyone else, signed out included, gets the meeting's web page at once.
 */
export async function followMeetingLink(link: MeetingLink, signedIn: boolean): Promise<void> {
  if (backToRunningRoom()) return;
  if (signedIn && link.ref && (await opensHere(link.ref))) {
    openLinked(meetingHref(link.ref));
    return;
  }
  await Linking.openURL(meetingPageUrl(link.token));
  leaveLink();
}
