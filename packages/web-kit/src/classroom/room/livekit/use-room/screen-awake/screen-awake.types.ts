import type { RoomEventName, RoomJoinResult } from '@ab/schedule';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';

/** A held Screen Wake Lock: the phone keeps its screen on until it is released. */
export interface ScreenLock {
  release: () => Promise<void>;
}

/** Asks the platform for a screen lock; a refused or missing API rejects. */
export type RequestScreenLock = () => Promise<ScreenLock>;

export interface HoldInput {
  request: RequestScreenLock;
  trace: (event: RoomEventName) => void;
}

export interface ScreenAwakeInput {
  status: RoomStatus;
  join: Pick<RoomJoinResult, 'room' | 'token' | 'role' | 'agora'>;
  request: RequestScreenLock;
}

export interface ScreenAwake {
  /** The person left: the screen may switch off again. */
  release: () => void;
}
