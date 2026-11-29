import type { PayoutView } from '@/features/finance/payouts/api';
import type { PayoutAction } from '@/features/finance/payouts/list/payout-columns';

export interface PayoutsPageProps {
  month: string;
  onMonth: (month: string) => void;
}

export type PayoutHandlers = Record<PayoutAction, (p: PayoutView) => void>;
