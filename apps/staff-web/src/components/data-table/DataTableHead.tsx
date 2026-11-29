import type { Header, ReactTable, RowData } from '@tanstack/react-table';
import { cn } from '@ab/web-kit';
import { nextSortDir } from './client-sort';
import type { DataTableFeatures, DataTableSort } from './data-table-features';
import { HeadLabel, type SortState } from './HeadLabel';

const ARIA_SORT = { asc: 'ascending', desc: 'descending', none: 'none' } as const;

/** How a column sorts: server (`sort` prop + `meta.sortKey`), client (TanStack), or not at all. */
function sortStateOf<T extends RowData>(
  header: Header<DataTableFeatures, T>,
  sort?: DataTableSort,
): SortState | null {
  const column = header.column;
  if (sort) {
    const key = column.columnDef.meta?.sortKey;
    if (!key) return null;
    const dir = sort.key === key ? (sort.dir ?? 'asc') : false;
    const toggle = () => {
      const next = nextSortDir(dir);
      sort.onChange(next === false ? {} : { key, dir: next });
    };
    return { dir, toggle };
  }
  if (!column.getCanSort()) return null;
  const dir = column.getIsSorted();
  const toggle = () => {
    const next = nextSortDir(dir);
    if (next === false) column.clearSorting();
    else column.toggleSorting(next === 'desc', false);
  };
  return { dir, toggle };
}

export interface DataTableHeadProps<T extends RowData> {
  table: ReactTable<DataTableFeatures, T>;
  sort?: DataTableSort | undefined;
}

/** The <thead>: sortable columns get `aria-sort` and a button (header text + arrow) that cycles. */
export function DataTableHead<T extends RowData>({ table, sort }: DataTableHeadProps<T>) {
  return (
    <thead>
      {table.getHeaderGroups().map((group) => (
        <tr key={group.id}>
          {group.headers.map((header) => {
            const state = header.isPlaceholder ? null : sortStateOf(header, sort);
            return (
              <th
                key={header.id}
                scope="col"
                aria-sort={state ? ARIA_SORT[state.dir || 'none'] : undefined}
                className={cn(
                  'border-b border-rule px-2 py-[9px] text-start text-xs font-semibold whitespace-nowrap text-ink-3',
                  header.column.columnDef.meta?.headClassName,
                )}
              >
                <HeadLabel
                  label={header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  state={state}
                />
              </th>
            );
          })}
        </tr>
      ))}
    </thead>
  );
}
