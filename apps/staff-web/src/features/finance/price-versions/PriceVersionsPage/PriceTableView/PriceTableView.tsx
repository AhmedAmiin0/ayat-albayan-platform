import { t } from '@ab/web-kit';
import { DataTable } from '@/components/data-table/DataTable';
import { priceRows } from '@/features/finance/price-versions/price-rows';
import { versionText } from '@/features/finance/price-versions/version-text';
import { priceTableColumns } from './price-table-columns';
import type { PriceTableViewProps } from './PriceTableView.types';

/** The SAR base prices of one version; other currencies are converted from these on quotes. */
export function PriceTableView({ version }: PriceTableViewProps) {
  const w = t.priceVersions;
  const title = versionText(w.tableTitle, version.version);
  const rows = priceRows(version.data);
  return (
    <section aria-label={title} className="grid content-start gap-2">
      <h2 className="font-display text-h4 font-bold text-ink">{title}</h2>
      <DataTable
        label={title}
        columns={priceTableColumns}
        data={rows}
        getRowId={(row) => row.id}
      />
      <p className="text-xs text-ink-3">{w.readOnly}</p>
    </section>
  );
}
