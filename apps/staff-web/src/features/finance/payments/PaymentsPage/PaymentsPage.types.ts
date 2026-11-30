import type { PaymentView } from '@/features/finance/payments/api';
import type { PaymentAction } from '@/features/finance/payments/payment-menu';
import type { PaymentsUrlSearch } from '@/features/finance/payments/search';
import type { usePaymentsPage } from './use-payments-page';

/** A filter or sort change goes back to page 1 (the route drops `page: undefined`). */
export interface PaymentsPageProps {
  search: PaymentsUrlSearch;
  onSearch: (patch: Partial<PaymentsUrlSearch>) => void;
}

export type PaymentsPageView = ReturnType<typeof usePaymentsPage>;

export interface OpenPayment {
  payment: PaymentView;
  action: PaymentAction;
}
