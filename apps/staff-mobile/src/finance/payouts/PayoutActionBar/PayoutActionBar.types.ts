import type { PayoutView } from '@ab/money';

export type Move = 'approve' | 'reopen' | 'unpay';

export interface PayoutActionBarProps {
  payout: PayoutView;
  onPay: () => void;
  onDone: (move: Move) => void;
}
