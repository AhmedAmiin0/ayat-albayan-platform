import type { CrmContactDetail } from '@ab/shared';

export interface EditContactDialogProps {
  contact: CrmContactDetail;
  onClose: () => void;
}
