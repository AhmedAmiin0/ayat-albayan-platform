import type { StaffFile } from '@ab/shared';

/** What is being done with the whole file; null: nothing. */
export type FileTask = 'edit' | 'end' | 'undo' | 'remove' | null;

export interface FileDialogsProps {
  person: StaffFile;
  task: FileTask;
  onClose: () => void;
  onRemoved: () => Promise<void>;
}
