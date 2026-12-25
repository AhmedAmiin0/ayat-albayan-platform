import type { StaffFile } from '@ab/shared';

export interface RemoveFileDialogProps {
  person: StaffFile;
  onClose: () => void;
  /** Leaves the page of a file that is gone; kept once it has left. */
  onRemoved: () => Promise<void>;
}
