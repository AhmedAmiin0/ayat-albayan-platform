import type { ReactTable, Row, RowData } from '@tanstack/react-table';
import type { DataTableFeatures } from '@/components/data-table/data-table-features';

export interface DataTableBodyProps<T extends RowData> {
  table: ReactTable<DataTableFeatures, T>;
  rows: Row<DataTableFeatures, T>[];
  /** The empty row spans every column. */
  colSpan: number;
  emptyText?: string | undefined;
  onRowClick?: ((row: T) => void) | undefined;
}
