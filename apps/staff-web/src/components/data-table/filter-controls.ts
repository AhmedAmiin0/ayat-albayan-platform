import type { Header, ReactTable, RowData } from '@tanstack/react-table';
import type { ColumnFilterControl } from '@/components/table-toolbar/types';
import type { DataTableFeatures, DataTableFilters } from './data-table-features';

/** A header's plain text (`() => t.x` or a string) for filter labels, else the column id. */
export function headerText<T extends RowData>(header: Header<DataTableFeatures, T>): string {
  const def = header.column.columnDef.header;
  const text: unknown = typeof def === 'function' ? def(header.getContext()) : def;
  return typeof text === 'string' ? text : header.column.id;
}

export interface FilterControlsOptions {
  /** Server filters (controlled); wins over `clientFilter`. */
  filters?: DataTableFilters | undefined;
  clientFilter?: boolean | undefined;
}

type FilterHeader<T extends RowData> = Header<DataTableFeatures, T>;
type ControlBase = Omit<ColumnFilterControl, 'key' | 'value' | 'onChange'>;

/** A server filter: the value lives in the URL under the column's filter key. */
function serverControl<T extends RowData>(
  header: FilterHeader<T>,
  base: ControlBase,
  filters: DataTableFilters,
): ColumnFilterControl {
  const key = header.column.columnDef.meta?.filterKey ?? header.column.id;
  const onChange = (value: string) => filters.onChange(key, value);
  return { ...base, key, value: filters.values[key] ?? '', onChange };
}

/** A client filter: TanStack holds the value; an empty box clears it. */
function clientControl<T extends RowData>(
  header: FilterHeader<T>,
  base: ControlBase,
): ColumnFilterControl {
  const { column } = header;
  const current = column.getFilterValue();
  const onChange = (value: string) => column.setFilterValue(value === '' ? undefined : value);
  return { ...base, key: column.id, value: typeof current === 'string' ? current : '', onChange };
}

function controlOf<T extends RowData>(
  header: FilterHeader<T>,
  filters: DataTableFilters | undefined,
): ColumnFilterControl[] {
  const meta = header.column.columnDef.meta;
  if (!meta?.filter || header.isPlaceholder) return [];
  const base = {
    id: header.column.id,
    label: headerText(header),
    filter: meta.filter,
    search: meta.search,
  };
  return [filters ? serverControl(header, base, filters) : clientControl(header, base)];
}

/** The filter controls of every column with `meta.filter`, wired to the server or the table. */
export function filterControls<T extends RowData>(
  table: ReactTable<DataTableFeatures, T>,
  { filters, clientFilter }: FilterControlsOptions,
): ColumnFilterControl[] {
  if (!filters && !clientFilter) return [];
  return table.getFlatHeaders().flatMap((header) => controlOf(header, filters));
}
