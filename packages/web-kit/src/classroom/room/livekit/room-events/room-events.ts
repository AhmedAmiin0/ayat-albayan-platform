import {
  roomEventRoutes,
  type RoomEventName,
  type RoomEventReport,
  type RoomJoinResult,
} from '@ab/schedule';
import { publicCall } from '@ab/web-kit/lib/http/api';
import { roomEventsOn } from './room-events-switch';
import { tokenIdentity } from './token-identity';
import { uaFamily } from './ua-family';

type RoomEventSink = (report: RoomEventReport) => Promise<unknown>;

const toApi: RoomEventSink = (body) => publicCall({ route: roomEventRoutes.report, body });

const silent: RoomEventSink = () => Promise.resolve();

let installed: RoomEventSink | null = null;

/** Tests capture trace lines here; without one, only an app that startApp enabled sends. */
export function installRoomEvents(send: RoomEventSink): void {
  installed = send;
}

const sink: RoomEventSink = (report) => (installed ?? (roomEventsOn() ? toApi : silent))(report);

/** A browser error name or a LiveKit reason as a short code: free text never leaves the page. */
const reasonCode = (reason: string): string => reason.replace(/[^A-Za-z0-9_]/g, '').slice(0, 40);

/** One fire-and-forget trace line for this room (R-NFR-07); a failed send is dropped. */
export function reportRoomEvent(
  join: Pick<RoomJoinResult, 'room' | 'token' | 'role' | 'agora'>,
  event: RoomEventName,
  reason?: string,
): void {
  const report: RoomEventReport = {
    event,
    room: join.room,
    identity: join.agora?.identity ?? tokenIdentity(join.token),
    role: join.role,
    ua: uaFamily(navigator.userAgent),
    ...(reason && { reason: reasonCode(reason) }),
  };
  void Promise.resolve(report)
    .then(sink)
    .catch(() => undefined);
}
