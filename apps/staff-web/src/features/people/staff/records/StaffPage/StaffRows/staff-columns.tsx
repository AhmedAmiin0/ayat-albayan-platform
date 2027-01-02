import type { StaffRow } from '@ab/shared';
import { createColumnHelper } from '@tanstack/react-table';
import { t } from '@ab/web-kit';
import type { DataTableFeatures } from '@/components/data-table/DataTable';
import { PersonCell } from './PersonCell';
import { sentIn, workText } from './staff-row-text';
import { StateCell } from './StateCell';

const L = t.hr.list;
const col = createColumnHelper<DataTableFeatures, StaffRow>();

const WHO = col.columns([
  col.accessor('name', {
    header: () => L.columns.person,
    cell: ({ row }) => <PersonCell person={row.original} />,
    meta: { className: 'max-sm:order-1 max-sm:basis-full' },
  }),
  col.accessor((row) => row.department?.name ?? L.noDepartment, {
    id: 'department',
    header: () => L.columns.department,
    meta: { className: 'text-ink-2 max-sm:order-3' },
  }),
  col.accessor((row) => row.manager?.name ?? L.noManager, {
    id: 'manager',
    header: () => L.columns.manager,
    // A bare name says nothing without its head, so a stacked row on a phone leaves it out.
    meta: { className: 'text-ink-2 max-sm:hidden' },
  }),
]);
const WORK = col.columns([
  col.accessor(workText, {
    id: 'work',
    header: () => L.columns.work,
    meta: { className: 'text-ink-2 max-sm:order-4' },
  }),
]);
const stateColumn = (hasPapers: boolean) =>
  col.columns([
    col.display({
      id: 'state',
      header: () => (hasPapers ? L.columns.papers : L.columns.state),
      cell: ({ row }) => <StateCell person={row.original} />,
      meta: { className: 'max-sm:order-2 max-sm:basis-full' },
    }),
  ]);

/** A column for what the server sent this caller, and none for what it left out. */
export function staffColumns(rows: readonly StaffRow[]) {
  const sent = sentIn(rows);
  return [...WHO, ...(sent.work ? WORK : []), ...(sent.state ? stateColumn(sent.papers) : [])];
}
