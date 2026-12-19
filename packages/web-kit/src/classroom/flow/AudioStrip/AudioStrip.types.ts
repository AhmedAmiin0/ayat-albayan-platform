export interface AudioStripProps {
  /** The browser holds the room's sound back (the snapshot's canPlayAudio is false). */
  blocked: boolean;
  /** The last try to play it was refused: the line asks for another tap. */
  failed: boolean;
  /** Plays it; any tap or key in the room does too (useAudioUnlock). */
  onPlay: () => void;
}
