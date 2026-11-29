import { t } from '@ab/web-kit';
import { formatDate } from '@/features/sales/leads';
import { Amount } from '@/features/finance/subscriptions';
import type { EntryPaymentsProps } from './EntryPayments.types';

export function EntryPayments({ payments }: EntryPaymentsProps) {
  return (
    <div className="grid gap-1 text-sm">
      <p className="text-xs font-semibold text-ink-3">{t.sales.history.payments}</p>
      {payments.length === 0 && <p className="text-ink-3">{t.sales.history.noPayments}</p>}
      <ul>
        {payments.map((p) => (
          <li key={p.id}>
            {formatDate(p.paid_at)} — {t.enums.paymentKind[p.kind]} —{' '}
            <Amount amount={p.amount} currency={p.currency} />
          </li>
        ))}
      </ul>
    </div>
  );
}
