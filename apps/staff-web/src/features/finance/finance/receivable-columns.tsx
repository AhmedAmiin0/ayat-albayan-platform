import { AGING_BUCKETS, owedFor, type ReceivableRow } from '@ab/money';
import { Link } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';
import type { DataTableFeatures } from '@/components/data-table/DataTable';
import { Amount } from '@/features/finance/subscriptions/balance/Amount';
import { t } from '@ab/web-kit';
import { readableName } from '@ab/core';

const col = createColumnHelper<DataTableFeatures, ReceivableRow>();

const bucketOptions = AGING_BUCKETS.map((b) => ({ value: b, label: t.finance.aging[b] }));

/** Client sort and filter, since the whole list is loaded. */
export const receivableColumns = col.columns([
  col.accessor((r) => r.student.name, {
    id: 'student',
    header: () => t.subscriptions.student,
    cell: (c) => (
      <Link
        to="/admin/students/$studentId"
        params={{ studentId: c.row.original.student.id }}
        className="font-semibold text-ink hover:underline"
      >
        {c.getValue()}
      </Link>
    ),
    meta: { className: 'max-sm:order-1 max-sm:flex-[1_1_60%]', filter: { kind: 'text' } },
  }),
  col.accessor((r) => r.guardian?.name ?? '', {
    id: 'guardian',
    header: () => t.finance.guardian,
    cell: (c) => <span className="text-ink-3">{readableName(c.getValue()) ?? '—'}</span>,
    meta: { className: 'max-sm:order-3 max-sm:text-xs', filter: { kind: 'text' } },
  }),
  col.accessor('owed', {
    header: () => t.finance.owed,
    cell: (c) => (
      <Amount amount={c.getValue()} currency={c.row.original.currency} className="font-semibold" />
    ),
    meta: { className: 'max-sm:order-2' },
  }),
  col.accessor('paid', {
    header: () => t.finance.paid,
    cell: (c) => (
      <span className="text-ink-3">
        {t.payments.paidOf
          .replace('{paid}', String(c.getValue()))
          .replace('{price}', String(owedFor(c.row.original)))}
      </span>
    ),
    meta: { className: 'max-sm:order-4 max-sm:text-xs' },
  }),
  col.accessor('days_overdue', {
    header: () => t.finance.daysOverdue,
    cell: (c) => (
      <span className={c.getValue() > 60 ? 'font-semibold text-act' : 'text-ink-2'}>
        {t.finance.daysLate.replace('{count}', String(c.getValue()))}
      </span>
    ),
    meta: { className: 'max-sm:order-5 max-sm:text-xs' },
  }),
  col.accessor('bucket', {
    header: () => t.finance.agingBucket,
    cell: (c) => <span className="text-ink-2">{t.finance.aging[c.getValue()]}</span>,
    meta: {
      className: 'max-sm:order-6 max-sm:text-xs',
      filter: { kind: 'select', options: bucketOptions },
    },
  }),
]);
