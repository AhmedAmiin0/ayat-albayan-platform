import type { SubscriptionCancel } from '@ab/money';


export interface CancelPackageDialogProps {
  /** The package: its booked lessons are counted in the confirmation. */
  subscriptionId: string;
  label: string;
  /** The booked lessons the API cancelled with the package (admin or sales cancel). */
  cancel: (body: SubscriptionCancel) => Promise<number>;
  /** What a cancel makes stale (default MONEY_KEY; the sales chat passes its own). */
  staleKey?: readonly unknown[];
  onClose: () => void;
  onDone: (message: string) => void;
}
