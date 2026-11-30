import { subscriptionStatusStyle } from '@ab/money';
import { StatusChip, t } from '@ab/web-kit';
import { unpaidFlagged } from '@/features/finance/subscriptions/format';
import { BalanceActions } from './BalanceActions';
import type { BalanceHeadProps } from './BalanceHead.types';

export function BalanceHead({ view, current, owes, open }: BalanceHeadProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <h2 id="balance-title" className="font-display text-h3 font-bold">
        {t.subscriptions.balance}
      </h2>
      {current && (
        <StatusChip
          size="sm"
          {...subscriptionStatusStyle[current.status]}
          label={t.enums.subscriptionStatus[current.status]}
        />
      )}
      {view && unpaidFlagged(current, view.remaining) && (
        <StatusChip size="sm" tone="act" glyph="struck" label={t.subscriptions.unpaidFlag} />
      )}
      <BalanceActions current={current} owes={owes} open={open} />
    </div>
  );
}
