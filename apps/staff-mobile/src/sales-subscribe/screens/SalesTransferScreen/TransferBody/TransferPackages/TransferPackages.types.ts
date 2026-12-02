import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';

export interface TransferPackagesProps {
  open: SalesMoneySubscriptionView[];
  sub: SalesMoneySubscriptionView | undefined;
  phone: string;
  bind: { phone?: string };
  onPick: (id: string) => void;
  onDone: (payment: SalesPaymentView) => void;
}
