import type { PayoutView } from '@/features/finance/payouts/api';

export interface PayPayoutDialogProps {
  payout: PayoutView;
  onClose: () => void;
  onSaved: () => void;
}
