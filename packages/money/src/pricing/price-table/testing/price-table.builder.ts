import type { PriceTable } from '../price-table.schemas';
import { PRICE_TABLE_V1 } from '../price-table.v1';

type Three = PriceTable['monthly']['base'];

const up3 = (b: Three, by: number): Three => ({ 30: b[30] + by, 45: b[45] + by, 60: b[60] + by });

function raised(table: PriceTable, by: number): PriceTable {
  const [a, b, c, d] = table.tiers;
  const w = table.weekly.base;
  return {
    tiers: [
      { ...a, base: up3(a.base, by) },
      { ...b, base: up3(b.base, by) },
      { ...c, base: up3(c.base, by) },
      { ...d, base: up3(d.base, by) },
    ],
    weekly: { ...table.weekly, base: { ...up3(w, by), 90: w[90] + by } },
    monthly: { ...table.monthly, base: up3(table.monthly.base, by) },
  };
}

interface PriceTableBuilder {
  /** Every SAR base of the table plus `by`. */
  raisedBy: (by: number) => PriceTableBuilder;
  build: () => PriceTable;
}

/** Version 1, or a later version made from it: `aPriceTable().raisedBy(10).build()`. */
export function aPriceTable(table: PriceTable = PRICE_TABLE_V1): PriceTableBuilder {
  return { raisedBy: (by) => aPriceTable(raised(table, by)), build: () => table };
}
