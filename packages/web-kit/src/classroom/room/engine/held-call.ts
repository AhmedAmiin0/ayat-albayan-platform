import {
  BOTH_ON,
  EMPTY_SNAPSHOT,
  type MediaChoice,
  type RoomSnapshot,
} from '@ab/web-kit/classroom/room/components/room-types';
import type { HeldCall } from './engine.types';

/**
 * The room before its SDK is here: still connecting, its microphone and camera as last asked for.
 * The engine joins with them, so taps made meanwhile are not replayed: only the last one counts.
 */
export function heldCall(tell: (snap: RoomSnapshot) => void): HeldCall {
  let snap = EMPTY_SNAPSHOT;
  const asked: Partial<MediaChoice> = {};
  const read = (next: RoomSnapshot) => {
    snap = next;
    tell(snap);
  };
  return {
    snapshot: () => snap,
    setMic: (on) => {
      asked.mic = on;
      read({ ...snap, micOn: on });
      return Promise.resolve();
    },
    setCamera: (on) => {
      asked.cam = on;
      read({ ...snap, camOn: on });
      return Promise.resolve();
    },
    disconnect: () => read({ ...EMPTY_SNAPSHOT, status: 'ended' }),
    media: (chosen = BOTH_ON) => ({ ...chosen, ...asked }),
  };
}
