import type { RowData } from '@tanstack/react-table';
import { t, cn } from '@ab/web-kit';
import type { DataTableBodyProps } from './DataTableBody.types';

/** Hairline rows with a sunk hover, or the one «nothing here» row. */
export function DataTableBody<T extends RowData>(props: DataTableBodyProps<T>) {
  const { table, rows, onRowClick } = props;
  return (
    <tbody>
      {rows.length === 0 ? (
        <tr>
          <td colSpan={props.colSpan} className="px-2 py-6 text-center text-ink-3">
            {props.emptyText ?? t.common.empty}
          </td>
        </tr>
      ) : (
        rows.map((row) => (
          <tr
            key={row.id}
            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
            className={cn(
              'transition-colors duration-[120ms] hover:bg-sunk/75',
              onRowClick && 'cursor-pointer',
            )}
          >
            {row.getAllCells().map((cell) => (
              <td
                key={cell.id}
                className={cn(
                  'border-b border-rule px-2 py-2.5 align-middle leading-[1.4] whitespace-nowrap',
                  cell.column.columnDef.meta?.className,
                )}
              >
                <table.FlexRender cell={cell} />
              </td>
            ))}
          </tr>
        ))
      )}
    </tbody>
  );
}
