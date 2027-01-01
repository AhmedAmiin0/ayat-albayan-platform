import { PAYOUT_STATUSES } from '@ab/catalog';
import { Button, t } from '@ab/web-kit';
import { z } from 'zod';
import type { PayoutView } from '@/features/finance/payouts/api';
import { payoutActionSchema, type PayoutAction } from './payout-action.schemas';

type Props = {
  payout: PayoutView;
  approving: boolean;
  may: (action: PayoutAction) => boolean;
  onAction: (action: PayoutAction) => void;
};

const ACTIONS = z
  .record(z.enum(PAYOUT_STATUSES), z.array(payoutActionSchema))
  .readonly()
  .decode({
    draft: ['approve'],
    approved: ['pay', 'reopen'],
    paid: ['receipt', 'unpay'],
  });

const look = z.object({ label: z.string(), variant: z.enum(['secondary', 'ghost']) });
const LOOK = z
  .record(payoutActionSchema, look)
  .readonly()
  .decode({
    approve: { label: t.payouts.approve, variant: 'secondary' },
    pay: { label: t.payouts.markPaid, variant: 'secondary' },
    reopen: { label: t.finance.reopen, variant: 'ghost' },
    unpay: { label: t.finance.unpay, variant: 'ghost' },
    receipt: { label: t.earnings.viewReceipt, variant: 'secondary' },
  });

export function PayoutActions({ payout, approving, may, onAction }: Props) {
  const offered = ACTIONS[payout.status].filter(
    (action) => may(action) && (action !== 'receipt' || payout.has_receipt),
  );
  if (offered.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {offered.map((action) => (
        <Button
          key={action}
          type="button"
          variant={LOOK[action].variant}
          size="sm"
          disabled={approving}
          onClick={() => onAction(action)}
        >
          {approving ? t.payouts.approving : LOOK[action].label}
        </Button>
      ))}
    </div>
  );
}
