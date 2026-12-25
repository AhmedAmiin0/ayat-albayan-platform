import type { DeviceChoice } from '../../model/device-memory.types';
import type { MediaWish } from '../../model/room-types';

/** The kept choice: undefined until it is read, null when none was ever kept. */
export type Kept = DeviceChoice | null | undefined;

export interface Entry {
  /** Opened from the lesson-started push: straight in with the microphone on. */
  direct: boolean;
  /** The family's room: the kept choice skips the preview (the staff see it every time). */
  remember: boolean;
}

const BOTH: MediaWish = { mic: true, cam: true };
const UNREAD: MediaWish = { mic: true, cam: false };
const camOf = (kept: Kept, unchosen: boolean): boolean => kept?.cam ?? unchosen;

/**
 * Before any press. A camera never chosen starts on, but off from the push, and in the family's
 * room until its kept choice is read.
 */
export function startWish({ direct, remember }: Entry, kept: Kept): MediaWish {
  if (direct) return { mic: true, cam: camOf(kept, false) };
  if (!remember) return BOTH;
  return kept === undefined ? UNREAD : { mic: kept?.mic ?? true, cam: camOf(kept, true) };
}

/** Nothing left to ask in the preview; a camera never chosen counts once the phone allows it. */
export const complete = (kept: Kept, camAllowed: boolean): boolean =>
  kept ? kept.cam !== undefined || !camAllowed : false;

/** An «allow» chooses the camera on, unless a choice was kept already. */
export const cameraChosen = (kept: Kept): Kept =>
  kept && kept.cam === undefined ? { ...kept, cam: true } : kept;
