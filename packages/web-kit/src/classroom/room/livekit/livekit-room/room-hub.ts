import {
  EMPTY_SNAPSHOT,
  type RoomSnapshot,
  type RoomStatus,
} from '@ab/web-kit/classroom/room/components/room-types';
import { snapshotOf, type RoomLike } from '@ab/web-kit/classroom/room/livekit/snapshot';
import type { RoomHub } from './room-hub.types';

/** The room's last snapshot and its listeners: every change re-reads the room and tells them. */
export function roomHub(room: RoomLike): RoomHub {
  const listeners = new Set<(s: RoomSnapshot) => void>();
  let status: RoomStatus = 'connecting';
  let speaking: ReadonlySet<string> = new Set<string>();
  let last = EMPTY_SNAPSHOT;
  const emit = () => {
    last = snapshotOf(room, status, speaking);
    listeners.forEach((l) => l(last));
  };
  return {
    emit,
    last: () => last,
    setStatus: (next) => {
      status = next;
      emit();
    },
    setSpeaking: (identities) => {
      speaking = identities;
      emit();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
