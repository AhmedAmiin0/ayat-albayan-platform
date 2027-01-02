import type { StaffFile } from '@ab/shared';

export interface UndoEndDialogProps {
  person: StaffFile;
  onClose: () => void;
}
