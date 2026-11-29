import { cancelOffered, countsForMoney, isCancelled, owesMore } from '@ab/money';
import { Button, t } from '@ab/web-kit';
import { pauseToggle } from './subscription-actions.helpers';
import type { SubscriptionActionsProps } from './SubscriptionActions.types';

export function SubscriptionActions({ subscription: s, handlers: h }: SubscriptionActionsProps) {
  const paused = s.status === 'paused';
  const togglePause = pauseToggle(h, paused);
  // An unused cancel is history only; a stopped one (991) still takes payments
  // and refunds (countsForMoney), never a pause.
  if (!countsForMoney(s)) return null;
  return (
    <div className="flex gap-2">
      {/* A stopped course owes its stored decision (owedFor), never price − paid. */}
      {owesMore(s) && (
        <Button type="button" variant="secondary" size="sm" onClick={() => h.onPay(s, 'payment')}>
          {t.payments.record}
        </Button>
      )}
      {s.paid > 0 && (
        <Button type="button" variant="ghost" size="sm" onClick={() => h.onPay(s, 'refund')}>
          {t.finance.refund}
        </Button>
      )}
      {h.canPause && !isCancelled(s) && (
        <Button type="button" variant="ghost" size="sm" onClick={() => togglePause(s)}>
          {paused ? t.coursePause.resume : t.coursePause.action}
        </Button>
      )}
      {cancelOffered(s) && (
        <Button type="button" variant="ghost" size="sm" onClick={() => h.onCancel(s)}>
          {t.subscriptions.cancel.action}
        </Button>
      )}
    </div>
  );
}
