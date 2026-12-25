import { EmptyState, t } from '@ab/web-kit';
import { DataTable } from '@/components/data-table/DataTable';
import { staffColumns } from './staff-columns';
import type { StaffRowsProps } from './StaffRows.types';

export function StaffRows({ rows, isPart, onOpen }: StaffRowsProps) {
  const L = t.hr.list;
  if (rows.length === 0 && !isPart) return <EmptyState title={L.empty}>{L.emptyHint}</EmptyState>;
  return (
    <DataTable
      fill
      stacked
      label={t.hr.parts.module.name}
      columns={staffColumns(rows)}
      data={rows}
      getRowId={(row) => row.id}
      onRowClick={(row) => onOpen(row.id)}
      emptyText={L.noMatch}
    />
  );
}
