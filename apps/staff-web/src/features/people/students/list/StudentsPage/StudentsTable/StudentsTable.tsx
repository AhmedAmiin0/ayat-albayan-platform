import { EmptyState, t } from '@ab/web-kit';
import { DataTable } from '@/components/data-table/DataTable';
import { TableBox } from '@/components/data-table/TableBox';
import { StudentKindSwitch } from '@/features/people/students/list/StudentKindSwitch';
import { StudentSearch } from '@/features/people/students/list/StudentSearch';
import type { StudentsTableProps } from './StudentsTable.types';

/** One primary action per screen, and the head already holds it. */
export function StudentsTable({ v, onOpen }: StudentsTableProps) {
  if (v.none) {
    return (
      <TableBox center>
        <EmptyState title={t.students.empty}>{t.students.emptyHint}</EmptyState>
      </TableBox>
    );
  }
  return (
    <DataTable
      fill
      stacked
      columns={v.columns}
      data={v.items}
      getRowId={(r) => r.id}
      onRowClick={(r) => onOpen(r.id)}
      emptyText={v.state.emptyText}
      sort={v.controls.sort}
      filters={v.controls.filters}
      toolbar={{
        search: <StudentSearch initial={v.search} onSearch={v.onSearch} />,
        extra: v.extra,
        total: v.total,
        end: <StudentKindSwitch {...v.kind} />,
      }}
    />
  );
}
