import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';

export interface LifeOptions {
  /** The `token` route: its refusal says why a call ended. */
  ask: () => Promise<unknown>;
  changed: () => void;
  /** The call is over: runs once, before `changed` tells the page. */
  over: () => void;
}

/** Where the call stands. Once over, nothing brings it back: a new join is a new client. */
export interface Life {
  status: () => RoomStatus;
  isOver: () => boolean;
  connected: () => void;
  /** Agora's word for the connection, with its reason when it dropped. */
  turned: (state: string, reason?: string) => void;
  /** The api refused this seat something; true when that ends the call. */
  refused: (error: unknown) => boolean;
  /** Why the join failed, when the api knows; the page then needs no other error. */
  explain: () => Promise<boolean>;
  left: () => void;
}
