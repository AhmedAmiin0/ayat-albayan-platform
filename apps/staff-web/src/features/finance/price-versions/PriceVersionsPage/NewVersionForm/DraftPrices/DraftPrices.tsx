import { t } from '@ab/web-kit';
import { packageCopy } from '@/features/finance/pricing';
import { editableCells } from '@/features/finance/price-versions/price-rows';
import type { DraftPricesProps } from './DraftPrices.types';

/** One group per package, named by it, so each length label reads in its package's context. */
export function DraftPrices({ rows, field }: DraftPricesProps) {
  return (
    <div className="grid gap-5">
      {rows.map((row) => (
        <fieldset key={row.id} className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold text-ink">
            {packageCopy(row.id).name} · {t.pricing.packages[row.id].sessions}
          </legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {editableCells(row).map(field)}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
