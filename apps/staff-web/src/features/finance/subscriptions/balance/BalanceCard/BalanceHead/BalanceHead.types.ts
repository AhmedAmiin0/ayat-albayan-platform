import type { StudentBalanceView, SubscriptionView } from '@ab/money';
import type { BalanceDialogKind } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceCard.types';

export interface BalanceHeadProps {
  view: StudentBalanceView | undefined;
  current: SubscriptionView | null;
  owes: boolean;
  open: (dialog: BalanceDialogKind) => void;
}

export type BalanceActionsProps = Omit<BalanceHeadProps, 'view'>;
