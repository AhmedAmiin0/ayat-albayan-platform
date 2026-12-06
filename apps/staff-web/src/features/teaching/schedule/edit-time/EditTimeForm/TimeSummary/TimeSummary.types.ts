import type { EditTimeConfirmProps } from '@/features/teaching/schedule/edit-time/EditTimeConfirm';

export interface TimeSummaryProps extends EditTimeConfirmProps {
  changed: boolean;
  /** A length the API takes; an odd one shows only its field's error. */
  valid: boolean;
}
