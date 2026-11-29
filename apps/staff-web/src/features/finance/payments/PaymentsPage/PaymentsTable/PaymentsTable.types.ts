import type { PaymentsPageView } from '@/features/finance/payments/PaymentsPage/PaymentsPage.types';

export interface PaymentsTableProps {
  view: PaymentsPageView;
  data: { page: number; total: number; pageSize: number };
}
