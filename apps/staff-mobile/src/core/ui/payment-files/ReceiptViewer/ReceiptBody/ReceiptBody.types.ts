import type { PaymentView } from '@ab/money';

export interface ReceiptBodyProps {
  payment: PaymentView;
  open: boolean;
}
