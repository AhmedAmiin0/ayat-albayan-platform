import type { RoomEventName } from '@ab/schedule';
import { z } from 'zod';
import { ENGINE_LOAD } from '@ab/web-kit/classroom/room/engine';
import {
  connectFailureText,
  type ConnectFailure,
} from '@ab/web-kit/classroom/room/livekit/connect-failure';
import type { MediaFailure, RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import type { ConnectWatch, JoinFault } from './use-room.types';

/** livekit-client's own socket timeout is 15 s too, but it is armed after steps that can stall. */
export const CONNECT_TIMEOUT_MS = 15_000;

/** One rejoin at once after a failed join; one more when the page comes back (usePageBack). */
export const AUTO_RETRIES = 1;

/**
 * Still waiting for the server's answer. Once it answered, livekit times the media itself
 * (peerConnectionTimeout, 15 s) and rejects connect(), so a slow link is not cut twice.
 */
export const unanswered = ({ status, signalled }: RoomSnapshot): boolean =>
  status === 'connecting' && !signalled;

/**
 * livekit-client never retries a first join, so a join the server has not answered by the
 * deadline has failed. Timed on the snapshot, not on connect(): that also waits for the mic and
 * camera prompts. A download that fails rejects connect() by itself. Returns the stop: after it,
 * nothing is reported.
 */
export function watchConnect(watch: ConnectWatch): () => void {
  let over = false;
  const fault = (f: JoinFault) => {
    if (over) return;
    over = true;
    watch.onFault(f);
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = () => {
    if (watch.stalled()) fault({ kind: 'timeout' });
  };
  watch.whenOpen(() => {
    if (!over) timer = setTimeout(deadline, CONNECT_TIMEOUT_MS);
  });
  // A join that ends after the stop or a fault is not this attempt's any more.
  const joined = (fails: MediaFailure[]) => over || watch.onJoined(fails);
  watch.connect().then(joined, (error: unknown) => fault({ kind: 'error', error }));
  return () => {
    over = true;
    clearTimeout(timer);
  };
}

/** livekit's ConnectionError reason, else the error's name. */
const reasonSchema = z
  .union([
    z.object({ reasonName: z.string().min(1) }).transform((e) => e.reasonName),
    z.object({ name: z.string().min(1) }).transform((e) => e.name),
  ])
  .catch('unknown');

/** A short code of the fault for the trace line (reportRoomEvent keeps only [A-Za-z0-9_]). */
export const faultReason = (fault: JoinFault): string =>
  fault.kind === 'timeout' ? 'timeout' : reasonSchema.parse(fault.error);

export const faultEvent = (fault: JoinFault): RoomEventName =>
  fault.kind === 'timeout' ? 'connect_timeout' : 'connect_failed';

/** Browsers may keep a module's failed or stalled fetch for the life of the page. */
export const needsReload = (fault: JoinFault): boolean => faultReason(fault) === ENGINE_LOAD;

const STALLED = { reasonName: 'Timeout' };

/** The words of the failed screen: a stalled join reads as a server that cannot be reached. */
export const faultText = (at: Pick<ConnectFailure, 'url' | 'side'>, fault: JoinFault): string =>
  connectFailureText({
    ...at,
    online: navigator.onLine,
    error: fault.kind === 'timeout' ? STALLED : fault.error,
    pageProtocol: window.location.protocol,
  });
