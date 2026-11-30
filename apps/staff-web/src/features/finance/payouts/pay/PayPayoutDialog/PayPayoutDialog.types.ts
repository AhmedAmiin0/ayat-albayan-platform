import type { PaymentMethod } from '@ab/catalog';
import type { PayoutView } from '@/features/finance/payouts/api';

export interface PayPayoutDialogProps {
  payout: PayoutView;
  onClose: () => void;
  onSaved: () => void;
}

export interface PayoutPayForm {
  day: string;
  method: PaymentMethod;
  note: string;
}
