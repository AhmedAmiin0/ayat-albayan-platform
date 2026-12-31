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

/** What the join button reads as the choice for later lessons. */
export interface AtJoin {
  entry: Entry;
  kept: DeviceChoice | null;
  /** Pressed in the preview, not in the room. */
  chosen: Partial<MediaWish>;
  camShown: boolean;
}

/** What the person last wanted on this screen, in the preview or the room, whichever came later. */
export interface Wish {
  wanted: MediaWish;
  /** The same for going in unasked: a camera that was never chosen stays off. */
  known: MediaWish;
  /** The kept choice is read. */
  ready: boolean;
  /**
   * Joining here keeps what the preview shows, and the next time uses it: a lesson in the family's
   * room. Not from the push, which shows the microphone on whatever was kept.
   */
  remembers: boolean;
  /** This entry goes in without the preview. */
  straight: boolean;
  /** One of the preview's buttons: wanted now, and in later lessons once joined. */
  choose: (part: Partial<MediaWish>) => void;
  /** One of the room's buttons: wanted for this visit only. */
  press: (part: Partial<MediaWish>) => void;
  /** The phone was asked and allows the camera: wanted from now on, unless it was kept off. */
  allowCamera: () => void;
  /** The camera comes on in the room: by its button, or allowed while connecting. */
  cameraOn: () => void;
  /**
   * Going in, after which a rejoin skips the preview. For this visit the camera stays as it was
   * shown, so one that is refused now never opens later without a press. A refused microphone
   * stays wanted, as someone has to be heard.
   */
  enter: (camShown: boolean) => void;
  /** The join button: a lesson's keeps the choice for later lessons, a meeting's keeps nothing. */
  confirm: (camShown: boolean) => void;
}
