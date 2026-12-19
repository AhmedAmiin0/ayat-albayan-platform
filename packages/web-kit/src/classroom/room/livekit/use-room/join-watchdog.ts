import type { RoomEventName } from '@ab/schedule';
import { z } from 'zod';
import { connectFailureText } from '@ab/web-kit/classroom/room/livekit/connect-failure';
import type { ConnectWatch, JoinFault } from './use-room.types';

/** livekit-client's own socket timeout is 15 s too, but it is armed after steps that can stall. */
export const CONNECT_TIMEOUT_MS = 15_000;

/** One rejoin at once after a failed join; one more when the page comes back (usePageBack). */
export const AUTO_RETRIES = 1;

/**
 * livekit-client never retries a first join, so a room still connecting after the deadline has
 * failed. Timed on the status, not on connect(): that also waits for the mic and camera prompts.
 * Returns the stop: after it, nothing is reported.
 */
export function watchConnect(watch: ConnectWatch): () => void {
  let over = false;
  const fault = (f: JoinFault) => {
    if (over) return;
    over = true;
    watch.onFault(f);
  };
  const timer = setTimeout(() => {
    if (watch.status() === 'connecting') fault({ kind: 'timeout' });
  }, CONNECT_TIMEOUT_MS);
  watch.connect().then(watch.onJoined, (error: unknown) => fault({ kind: 'error', error }));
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

const STALLED = { reasonName: 'Timeout' };

/** The words of the failed screen: a stalled join reads as a server that cannot be reached. */
export const faultText = (url: string, fault: JoinFault): string =>
  connectFailureText({
    url,
    error: fault.kind === 'timeout' ? STALLED : fault.error,
    pageProtocol: window.location.protocol,
  });
