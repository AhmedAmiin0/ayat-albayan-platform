import type { ReactNode } from 'react';
import type { EditableCell, PriceRow } from '@/features/finance/price-versions/price-rows';

export interface DraftPricesProps {
  rows: readonly PriceRow[];
  /** The bound field of one price: the form owns the fields, this lays them out. */
  field: (cell: EditableCell) => ReactNode;
}
