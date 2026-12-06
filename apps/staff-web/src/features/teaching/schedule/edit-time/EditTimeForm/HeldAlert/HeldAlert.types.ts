import type { PayoutLock } from '@/features/teaching/schedule/edit-time/EditTimeForm/EditTimeForm.types';

export interface HeldAlertProps {
  /** A closed payout month refused this length; null once the length is back. */
  lock: PayoutLock | null;
  /** Another admin moved the lesson first: this form may not overwrite it. */
  stale: boolean;
  wasLength: number;
  onRestore: () => void;
}
