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

/** What the person last wanted on this screen, in the preview or the room, whichever came later. */
export interface Wish {
  wanted: MediaWish;
  /** The same for going in unasked: a camera that was never chosen stays off. */
  known: MediaWish;
  /** The kept choice is read. */
  ready: boolean;
  /** This entry goes in without the preview. */
  straight: boolean;
  /** One of the person's own buttons. */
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
  /** The join button keeps the choice for later lessons; a camera only shown off is none. */
  confirm: (camShown: boolean) => void;
}
