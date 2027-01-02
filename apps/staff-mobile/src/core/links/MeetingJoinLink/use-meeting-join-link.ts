import { apiErrorCode, meetingByLinkQueryOptions, refusedByTheClock } from '@ab/client-core';
import { call, useRootGate, type GateStatus } from '@ab/mobile-kit';
import { roomFailure } from '@ab/mobile-kit/room';
import type { StaffMeetingLink } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { meetingPageUrl } from '@/classroom';
import { useViewerTz } from '@/core/lib/clock';
import { goHomeFrom } from '@/core/links/link-home';
import { useEnterRoom } from '@/core/links/use-enter-room';
import type { RoomEntry } from '@/core/links/use-enter-room.types';
import { useOpenExternal } from '@/core/links/use-open-external';
import type {
  ClosedRoom,
  MeetingJoinLinkProps,
  MeetingJoinLinkView,
} from './MeetingJoinLink.types';

const NOBODY: ReadonlySet<GateStatus> = new Set<GateStatus>(['booting', 'out']);

const idOf = ({ by, key }: StaffMeetingLink, found: { id: string } | undefined): string | null =>
  by === 'id' ? key : (found?.id ?? null);

/** The meeting a signed-in staff member's link names: by its id, or looked up by its token. */
function useLinkedMeeting({ link }: MeetingJoinLinkProps, signedIn: boolean) {
  const enabled = signedIn && link.by === 'token';
  const read = useQuery({ ...meetingByLinkQueryOptions(call, link.key), enabled });
  const id = signedIn ? idOf(link, read.data) : null;
  return { id, answeredAt: read.dataUpdatedAt, unknown: read.isError };
}

/** The room's clock alone keeps it closed: said in the app, which knows who asks. */
function closedOf({ error, retry }: RoomEntry, tz: string): ClosedRoom | null {
  if (!refusedByTheClock(error)) return null;
  const text = roomFailure(error, { kind: 'meeting', tz });
  return apiErrorCode(error) === 'join_not_open_yet' ? { text, onRetry: retry } : { text };
}

/**
 * The meeting's room for a signed-in staff member, or why it is closed now; its web page for
 * everyone else the room will not take, as the link's browser way opens it. Signed out, a token
 * lets a guest in there; an id opens nothing without a sign-in, so the app's own shows.
 */
export function useMeetingJoinLink(props: MeetingJoinLinkProps): MeetingJoinLinkView {
  const gate = useRootGate();
  const tz = useViewerTz();
  const { id, answeredAt, unknown } = useLinkedMeeting(props, !NOBODY.has(gate));
  const room = useEnterRoom({ kind: 'meeting', id, answeredAt });
  const closed = closedOf(room, tz);
  const signIn = gate === 'out' && props.link.by === 'id';
  const guest = gate === 'out' && !signIn;
  const refused = room.error !== null && closed === null;
  const onWeb = [guest, unknown, refused].includes(true);
  const failedUrl = useOpenExternal(onWeb ? meetingPageUrl(props.link) : null, gate);
  return { signIn, closed, failedUrl, goHome: goHomeFrom(gate) };
}
