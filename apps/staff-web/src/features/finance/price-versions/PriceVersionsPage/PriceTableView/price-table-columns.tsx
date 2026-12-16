import { formatAmount, WEEKLY_DURATIONS, type WeeklyDuration } from '@ab/money';
import { createColumnHelper } from '@tanstack/react-table';
import { Ltr, t } from '@ab/web-kit';
import type { DataTableFeatures } from '@/components/data-table/DataTable';
import { durationLabel, packageCopy } from '@/features/finance/pricing';
import type { PriceRow } from '@/features/finance/price-versions/price-rows';

const col = createColumnHelper<DataTableFeatures, PriceRow>();

const amountAt = (row: PriceRow, minutes: WeeklyDuration): number | null =>
  row.cells.find((c) => c.minutes === minutes)?.amount ?? null;

const amountCell = (amount: number | null) =>
  amount === null ? (
    <span className="text-ink-3">{t.priceVersions.noPrice}</span>
  ) : (
    <Ltr className="tabular-nums">{formatAmount(amount)}</Ltr>
  );

const durationColumn = (minutes: WeeklyDuration) =>
  col.accessor((row) => amountAt(row, minutes), {
    id: String(minutes),
    header: () => durationLabel(minutes),
    cell: (c) => amountCell(c.getValue()),
    meta: { className: 'text-ink' },
  });

/** A package per row, its SAR price per lesson length per column (weekly alone has 90). */
export const priceTableColumns = col.columns([
  col.accessor((row) => packageCopy(row.id).name, {
    id: 'package',
    header: () => t.priceVersions.packageColumn,
    cell: (c) => (
      <div className="grid">
        <span className="font-semibold text-ink">{c.getValue()}</span>
        <span className="text-2xs text-ink-3">
          {t.pricing.packages[c.row.original.id].sessions}
        </span>
      </div>
    ),
  }),
  ...WEEKLY_DURATIONS.map(durationColumn),
]);
