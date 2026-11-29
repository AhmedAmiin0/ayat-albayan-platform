import type { RenewalOverlap } from '@ab/shared';
import type { CancelUnpaid } from '@/subscribe/OpenPackageError/CancelUnpaidAction';

export interface OverlapErrorProps {
  overlap: RenewalOverlap;
  /** Sets the form's start day to the first allowed one; absent when the start cannot be set. */
  onStartFrom?: (from: string) => void;
  cancelUnpaid?: CancelUnpaid | undefined;
}
