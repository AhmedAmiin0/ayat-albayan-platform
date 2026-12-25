import type { MediaWish } from '../../model/room-types';

/** What the person last wanted on this screen, in the preview or the room, whichever came later. */
export interface Wish {
  wanted: MediaWish;
  /** The kept choice is read. */
  ready: boolean;
  /** This entry goes in without the preview. */
  straight: boolean;
  /** One of the person's own buttons. */
  press: (part: Partial<MediaWish>) => void;
  /** The phone was asked and allows the camera: wanted from now on, unless it was kept off. */
  allowCamera: () => void;
  /** The camera was allowed while the room connected, and comes on after all. */
  lateCamera: () => void;
  /**
   * Going in, after which a rejoin skips the preview. For this visit the camera stays as it was
   * shown, so one that is refused now never opens later without a press. A refused microphone
   * stays wanted, as someone has to be heard.
   */
  enter: (camShown: boolean) => void;
  /** The join button: what is chosen now is kept for later lessons. */
  confirm: (camShown: boolean) => void;
}
