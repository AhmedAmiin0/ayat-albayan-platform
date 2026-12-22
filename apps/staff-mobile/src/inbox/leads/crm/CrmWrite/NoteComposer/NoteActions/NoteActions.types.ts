import type { ComposerSend } from '@ab/mobile-kit';

export interface NoteActionsProps {
  send: ComposerSend;
  /** Opens the colleague picker; null for who may not mention. */
  mention: (() => void) | null;
}
