import {
  roomEventRoutes,
  type RoomEventName,
  type RoomEventReport,
  type RoomJoinResult,
} from '@ab/schedule';
import { publicCall } from '@ab/web-kit/lib/http/api';
import { tokenIdentity } from './token-identity';
import { uaFamily } from './ua-family';

type RoomEventSink = (report: RoomEventReport) => Promise<unknown>;

const toApi: RoomEventSink = (body) => publicCall({ route: roomEventRoutes.report, body });

// No sink until startApp installs one, so tests and stories send nothing.
let sink: RoomEventSink = () => Promise.resolve();

/** startApp: room trace lines go to the API (tests pass their own sink). */
export function installRoomEvents(send: RoomEventSink = toApi): void {
  sink = send;
}

/** A browser error name or a LiveKit reason as a short code: free text never leaves the page. */
const reasonCode = (reason: string): string => reason.replace(/[^A-Za-z0-9_]/g, '').slice(0, 40);

/** One fire-and-forget trace line for this room (R-NFR-07); a failed send is dropped. */
export function reportRoomEvent(
  join: Pick<RoomJoinResult, 'room' | 'token' | 'role'>,
  event: RoomEventName,
  reason?: string,
): void {
  const report: RoomEventReport = {
    event,
    room: join.room,
    identity: tokenIdentity(join.token),
    role: join.role,
    ua: uaFamily(navigator.userAgent),
    ...(reason && { reason: reasonCode(reason) }),
  };
  void Promise.resolve(report)
    .then(sink)
    .catch(() => undefined);
}
