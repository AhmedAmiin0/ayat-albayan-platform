import type { StaffFile } from '@ab/shared';

export interface EndedNoteProps {
  person: StaffFile;
  /** null: this caller changes nothing, and is not told what is open. */
  onUndo: (() => void) | null;
}
