import { Button, t } from '@ab/web-kit';
import type { PayoutView } from '@/features/finance/payouts/api';
import type { PayoutAction } from './payout-columns';

interface Props {
  payout: PayoutView;
  approving: boolean;
  onAction: (action: PayoutAction) => void;
}

export function PayoutActions({ payout, approving, onAction }: Props) {
  const btn = (
    action: PayoutAction,
    label: string,
    variant: 'secondary' | 'ghost' = 'secondary',
  ) => (
    <Button key={action} type="button" variant={variant} size="sm" onClick={() => onAction(action)}>
      {label}
    </Button>
  );
  if (payout.status === 'draft')
    return (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={approving}
        onClick={() => onAction('approve')}
      >
        {approving ? t.payouts.approving : t.payouts.approve}
      </Button>
    );
  if (payout.status === 'approved')
    return (
      <div className="flex flex-wrap gap-1.5">
        {[btn('pay', t.payouts.markPaid), btn('reopen', t.finance.reopen, 'ghost')]}
      </div>
    );
  return (
    <div className="flex flex-wrap gap-1.5">
      {payout.has_receipt && btn('receipt', t.earnings.viewReceipt)}
      {btn('unpay', t.finance.unpay, 'ghost')}
    </div>
  );
}
