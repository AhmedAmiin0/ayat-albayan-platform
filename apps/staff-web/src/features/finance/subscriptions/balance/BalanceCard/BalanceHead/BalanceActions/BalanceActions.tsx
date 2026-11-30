import { cancelOffered } from '@ab/money';
import { Button, t } from '@ab/web-kit';
import { EditStartDateAction } from '@/features/finance/subscriptions/start-date/EditStartDateAction';
import { EditUsedBeforeAction } from '@/features/finance/subscriptions/used-before/EditUsedBeforeAction';
import type { BalanceActionsProps } from '@/features/finance/subscriptions/balance/BalanceCard/BalanceHead/BalanceHead.types';

export function BalanceActions({ current, owes, open }: BalanceActionsProps) {
  return (
    <div className="ms-auto flex gap-2">
      {owes && (
        <Button type="button" variant="secondary" size="sm" onClick={() => open('pay')}>
          {t.payments.record}
        </Button>
      )}
      {current && <EditUsedBeforeAction pkg={current} />}
      {current && <EditStartDateAction pkg={current} />}
      {current && cancelOffered(current) && (
        <Button type="button" variant="ghost" size="sm" onClick={() => open('cancel')}>
          {t.subscriptions.cancel.action}
        </Button>
      )}
      <Button type="button" variant="secondary" size="sm" onClick={() => open('new')}>
        {t.subscriptions.new}
      </Button>
    </div>
  );
}
