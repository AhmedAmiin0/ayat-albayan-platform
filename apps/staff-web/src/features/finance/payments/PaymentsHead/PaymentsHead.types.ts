import type { PaymentFilters } from '@/features/finance/payments/api';

export interface PaymentsHeadProps {
  /** The list's filters: the CSV holds the same payments. */
  filters: PaymentFilters;
  onRecord: () => void;
}
