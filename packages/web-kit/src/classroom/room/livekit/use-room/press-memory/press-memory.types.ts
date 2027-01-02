import type { MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';

/** What each button was last pressed to; a device nobody pressed is absent. */
export type Presses = Partial<Record<MediaDevice, boolean>>;

/** The last presses of one room, kept by whoever outlives it. */
export interface PressMemory {
  /** Another lesson's room starts anew: a microphone closed in the last one may be wanted now. */
  of: (room: string) => Presses;
  keep: (room: string, presses: Presses) => void;
  forget: () => void;
}
