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
  /**
   * The join button: kept for later joins, and a rejoin on this screen goes straight in. The camera
   * as it was shown: refused and shown off, it never opens later without a press. A refused
   * microphone stays wanted, as someone has to be heard.
   */
  confirm: (camShown: boolean) => void;
}
