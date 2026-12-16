import { PRICE_TABLE_V1, type PriceTable } from '@ab/money';
import type { PriceListRow } from '@/modules/finance/price-lists/price-lists.types';

const BASE: PriceListRow = {
  id: '0b6f4e1a-2c3d-4e5f-8a9b-0c1d2e3f4a5b',
  version: 1,
  data: PRICE_TABLE_V1,
  published_at: '2026-12-01T00:00:00.000Z',
  created_by: null,
  note: null,
};

interface PriceListRowBuilder {
  withId: (id: string) => PriceListRowBuilder;
  withTable: (data: PriceTable) => PriceListRowBuilder;
  build: () => PriceListRow;
}

/** A published version: `aPriceListRow().withId('…').withTable(t).build()`. */
export function aPriceListRow(row: PriceListRow = BASE): PriceListRowBuilder {
  return {
    withId: (id) => aPriceListRow({ ...row, id }),
    withTable: (data) => aPriceListRow({ ...row, data }),
    build: () => row,
  };
}
