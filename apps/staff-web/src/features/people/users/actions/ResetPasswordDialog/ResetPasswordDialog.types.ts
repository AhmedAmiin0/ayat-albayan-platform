import type { UserDetail } from '@ab/shared';

export interface ResetPasswordDialogProps {
  user: UserDetail;
  onBack: () => void;
  onClose: () => void;
}
