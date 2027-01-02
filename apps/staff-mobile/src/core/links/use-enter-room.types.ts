import type { RoomKind } from '@ab/schedule';

export interface LinkedRoom {
  kind: RoomKind;
  /** null: not known yet, or not held in our rooms. */
  id: string | null;
  /** When the api last named this room, on the device's clock; a newer one is a newer press. */
  answeredAt: number;
}

export interface LastJoin {
  isIdle: boolean;
  isError: boolean;
  /** False when the reader had left before it answered. */
  data: boolean | undefined;
  submittedAt: number;
}

export interface RoomEntry {
  /** Why the last join let nobody in; null while none failed. */
  error: unknown;
  /** Joins once more. */
  retry: () => void;
}
