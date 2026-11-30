import type { StudentBalanceView, SubscriptionView } from '@ab/money';
import type { PickedStudent } from '@/features/finance/subscriptions/create/StudentPicker';

export interface BalanceCardProps {
  student: PickedStudent;
}

export type BalanceDialogKind = 'pay' | 'new' | 'cancel';

export interface BalanceCardView {
  isError: boolean;
  view: StudentBalanceView | undefined;
  current: SubscriptionView | null;
  owes: boolean;
  dialog: BalanceDialogKind | null;
  open: (dialog: BalanceDialogKind | null) => void;
  toast: string | null;
  dismissToast: () => void;
  saved: (message: string) => () => void;
  /** Closes the dialog and shows its message. */
  done: (message: string) => void;
}
