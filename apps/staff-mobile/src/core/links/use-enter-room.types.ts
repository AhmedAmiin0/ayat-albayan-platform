import type { RoomKind } from '@ab/schedule';

export interface LinkedRoom {
  kind: RoomKind;
  /** null: not known yet, or not held in our rooms. */
  id: string | null;
  /**
   * When the link last named this room, on the device's clock: the api's answer about it, or the
   * return to the app for a link that asks nothing. A newer one is a newer press.
   */
  answeredAt: number;
}

export interface LastJoin {
  isIdle: boolean;
  isError: boolean;
  submittedAt: number;
}

export interface RoomEntry {
  /** Why the last join let nobody in; null while none failed. */
  error: unknown;
  /** Joins once more. */
  retry: () => void;
}
