import type { PriceTable } from '@ab/money';

/** One published version of the price table (docs/71 Part 4). */
export interface PriceListRow {
  id: string;
  version: number;
  data: PriceTable;
  published_at: string;
  created_by: string | null;
  note: string | null;
}
