import type { Move } from '@/finance/payouts/PayoutActionBar/PayoutActionBar.types';

export interface PayoutAskProps {
  asking: Move;
  ask: string;
  confirmLabel: string;
  busy: boolean;
  error: string | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}
