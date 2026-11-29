import { PACKAGE_SIZES } from '@ab/catalog';
import { countsForMoney, owedFor, owesMore, subscriptionStatusStyle } from '@ab/money';
import { createColumnHelper } from '@tanstack/react-table';
import type { DataTableFeatures } from '@/components/data-table/DataTable';
import { Ltr, StatusChip, t, cn } from '@ab/web-kit';
import { Amount } from './balance/Amount';
import type { SubscriptionView } from './api';
import { moneyText, packageName, progressOf } from './format';
import { partPaidText } from './payment-lines';
import { SubscriptionActions, type SubscriptionHandlers } from './SubscriptionActions';

const col = createColumnHelper<DataTableFeatures, SubscriptionView>();

/** A trial is never a package. */
const packageOptions = PACKAGE_SIZES.filter((p) => p !== 'trial').map((p) => ({
  value: p,
  label: t.enums.packageSize[p],
}));

const packageColumn = col.accessor('package', {
  header: () => t.subscriptions.package,
  cell: (c) => packageName(c.row.original),
  meta: {
    className: 'max-sm:order-3 max-sm:text-xs',
    sortKey: 'package',
    filter: { kind: 'select', options: packageOptions },
  },
});

const priceColumn = col.accessor('price', {
  header: () => t.subscriptions.price,
  cell: (c) => {
    const s = c.row.original;
    return (
      <div className="grid">
        <Amount amount={s.price} currency={s.currency} className="font-semibold" />
        {owesMore(s) && countsForMoney(s) && (
          <span className="text-2xs text-ink-3">
            {t.payments.paidOf
              .replace('{paid}', moneyText(s.paid, s.currency))
              .replace('{price}', moneyText(owedFor(s), s.currency))}
          </span>
        )}
      </div>
    );
  },
  meta: { className: 'max-sm:order-4', sortKey: 'price' },
});

const balanceColumn = col.accessor('balance', {
  header: () => t.subscriptions.balance,
  cell: (c) => {
    if (!countsForMoney(c.row.original)) return <span className="text-sm text-ink-3">—</span>;
    const p = progressOf(c.getValue());
    return (
      <span className={cn('text-sm', p.tone === 'act' ? 'font-semibold text-act' : 'text-ink-2')}>
        {p.remainingLabel}
      </span>
    );
  },
  meta: { className: 'max-sm:order-5 max-sm:text-xs' },
});

const statusColumn = col.accessor('status', {
  header: () => t.subscriptions.status,
  cell: (c) => {
    // Why is this unpaid: 80 of 81 stays unpaid; the line says what is left.
    const part = partPaidText(c.row.original);
    return (
      <div className="grid justify-items-start gap-0.5">
        <StatusChip
          size="sm"
          {...subscriptionStatusStyle[c.getValue()]}
          label={t.enums.subscriptionStatus[c.getValue()]}
        />
        {part && <span className="text-2xs font-semibold text-act">{part}</span>}
      </div>
    );
  },
  meta: { className: 'max-sm:order-2', sortKey: 'status' },
});

/**
 * Packages list (R-SUB-01): student, package, price/paid, the package line, status, actions.
 * Server sort (R-NFR-08) on package, price and status; filters: the student's name and the
 * package here, the status in the page head. The student (an embedded name) and the package line
 * (derived from the lessons) do not sort server-side.
 */
export function subscriptionColumns(handlers: SubscriptionHandlers) {
  return col.columns([
    col.accessor('student', {
      header: () => t.subscriptions.student,
      cell: (c) => (
        <div className="grid">
          <button
            type="button"
            onClick={() => handlers.onOpen(c.getValue().id)}
            className="text-start font-semibold text-ink hover:underline"
          >
            {c.getValue().name}
          </button>
          <Ltr className="text-2xs text-ink-3">{c.getValue().code}</Ltr>
        </div>
      ),
      meta: { className: 'max-sm:order-1 max-sm:flex-[1_1_60%]', filter: { kind: 'text' } },
    }),
    packageColumn,
    priceColumn,
    balanceColumn,
    statusColumn,
    col.display({
      id: 'actions',
      header: () => t.common.actions,
      cell: (c) => <SubscriptionActions subscription={c.row.original} handlers={handlers} />,
      meta: { className: 'w-px max-sm:order-6' },
    }),
  ]);
}
