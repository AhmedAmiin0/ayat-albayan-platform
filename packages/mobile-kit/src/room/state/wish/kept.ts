import type { DeviceChoice } from '../../model/device-memory.types';
import { bothGranted } from '../../model/room-phase';
import type { CamMicAnswer, MediaWish } from '../../model/room-types';
import type { AtJoin, Entry, Kept } from './wish.types';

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

/** For going in unasked: a camera neither pressed nor kept stays off. */
export const knownWish = (wanted: MediaWish, pressed: Partial<MediaWish>, kept: Kept) => ({
  ...wanted,
  cam: pressed.cam ?? camOf(kept, false),
});

/** A camera shown off, as the phone refused it, is no choice. */
const offeredCam = ({ entry, kept, camShown }: AtJoin): boolean | undefined =>
  (startWish(entry, kept).cam && camShown) || kept?.cam;

/**
 * What the join button keeps for later lessons: the choice made before going in. What was pressed
 * inside is left out, so a mute there never makes a later lesson start silent.
 */
export const choiceAt = (at: AtJoin): DeviceChoice => ({
  mic: at.chosen.mic ?? at.kept?.mic ?? true,
  cam: at.chosen.cam ?? offeredCam(at),
});

/** Nothing left to ask in the preview; a camera never chosen counts once the phone allows it. */
export const complete = (kept: Kept, camAllowed: boolean): boolean =>
  kept?.mic !== undefined && (kept.cam !== undefined || !camAllowed);

/**
 * The next lesson goes straight in with what the preview shows. Not from the push, which shows the
 * microphone on whatever is kept, nor while the phone refuses a device: it is asked again first.
 */
export const keptForNext = ({ remember, direct }: Entry, allowed: CamMicAnswer): boolean =>
  remember && !direct && bothGranted(allowed);

/** An «allow» chooses the camera on, unless a choice was kept already. */
export const cameraChosen = (kept: Kept): Kept =>
  kept && kept.cam === undefined ? { ...kept, cam: true } : kept;
