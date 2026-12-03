import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { financeErrorText } from '@/finance/shared/errors';
import { amountText } from '@/finance/shared/format';
import { monthLabel } from '@/core/lib/money/payout-text';
import { openPayoutReceipt } from '@/finance/shared/receipt-link';
import { payoutActions } from '@/finance/payouts/payout-actions';
import { usePayoutMove } from '@/finance/payouts/use-payout-move';
import type { PayoutAskProps } from './PayoutAsk/PayoutAsk.types';
import type { Move, PayoutActionBarProps } from './PayoutActionBar.types';

/** docs/07 §6: the primary action sits alone; the rest share one ButtonRow. */
const isPrimary = (a: string) => a === 'approve' || a === 'pay';

export function usePayoutActionBar({ payout, onDone }: PayoutActionBarProps) {
  const [asking, setAsking] = useState<Move | null>(null);
  const [receiptError, setReceiptError] = useState(false);
  const move = usePayoutMove();
  const amount = amountText(payout.amount);
  const run = (m: Move, reason = '') =>
    move.mutate(m === 'unpay' ? { id: payout.id, move: m, reason } : { id: payout.id, move: m }, {
      onSuccess: () => {
        setAsking(null);
        onDone(m);
      },
    });
  const asks: Record<Move, string> = {
    approve: t.mobileFinance.payouts.approveAsk
      .replace('{teacher}', payout.teacher.display_name_ar)
      .replace('{month}', monthLabel(payout.month))
      .replace('{amount}', amount),
    reopen: t.finance.reopenBody.replace('{amount}', amount),
    unpay: t.finance.unpayBody.replace('{amount}', amount),
  };
  const actions = payoutActions(payout);
  const cancel = () => {
    move.reset();
    setAsking(null);
  };
  const askProps: PayoutAskProps | null = asking
    ? {
        asking,
        ask: asks[asking],
        confirmLabel: asking === 'approve' ? t.payouts.approve : t.finance.reopen,
        busy: move.isPending,
        error: move.isError ? financeErrorText(move.error) : null,
        onConfirm: (reason) => run(asking, reason),
        onCancel: cancel,
      }
    : null;
  return {
    askProps,
    setAsking,
    receiptError,
    openReceipt: () => {
      setReceiptError(false);
      openPayoutReceipt(payout.id).catch(() => setReceiptError(true));
    },
    primary: actions.filter(isPrimary),
    rest: actions.filter((a) => !isPrimary(a)),
  };
}
