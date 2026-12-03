import type { RoomSnapshot, RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';

export interface RoomHub {
  emit: () => void;
  last: () => RoomSnapshot;
  setStatus: (next: RoomStatus) => void;
  setSpeaking: (identities: ReadonlySet<string>) => void;
  subscribe: (listener: (s: RoomSnapshot) => void) => () => void;
}
