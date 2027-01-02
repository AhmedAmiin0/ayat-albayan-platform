import type { StaffFile } from '@ab/shared';

export interface EndWorkDialogProps {
  person: StaffFile;
  onClose: () => void;
}

export interface EndValues {
  ended_on: string;
  /** Empty until a reason is chosen: none is likelier than another. */
  end_kind: string;
}
