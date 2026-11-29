import type { PaymentView } from '@/features/finance/payments/api';

export interface EditPaymentDialogProps {
  payment: PaymentView;
  onClose: () => void;
}
