import type { ComposerTab } from '@ab/mobile-kit';

export interface NoteComposerProps {
  /** The conversation the note is saved on. */
  id: string;
  tabs: readonly ComposerTab[] | undefined;
}
