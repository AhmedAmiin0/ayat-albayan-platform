import type { CrmTag } from '@ab/shared';

export interface TagDialogProps {
  /** null: a new tag. */
  tag: CrmTag | null;
  onClose: () => void;
}
