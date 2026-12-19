import type { RoomHost } from '../host/host-types';
import type { ScreenShareInput, ScreenShareOptions } from '../screen-share';
import type { useRoomSession } from '../state/use-room-session';

const NO_SCREEN: ScreenShareOptions = { enabled: false };

type Session = ReturnType<typeof useRoomSession>;

const joinOf = ({ joined }: Session): ScreenShareInput['join'] => ({
  role: joined?.role ?? null,
  meet: joined?.meet === true,
});

const grantOf = (host: RoomHost | null | undefined) => host?.share ?? null;

/** The screen share rides on the session's client; only a host with a grant answers requests. */
export const screenInput = (
  session: Session,
  options: ScreenShareOptions | undefined,
  host: RoomHost | null | undefined,
): ScreenShareInput => ({
  client: session.client,
  snap: session.snap,
  join: joinOf(session),
  options: options ?? NO_SCREEN,
  grant: grantOf(host),
});
