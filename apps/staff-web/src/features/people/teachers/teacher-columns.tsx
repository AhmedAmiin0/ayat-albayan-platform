import { PROGRAMS, TEACHER_STATUSES } from '@ab/catalog';
import { formatPhone } from '@ab/core';
import { teacherStatusStyle } from '@ab/money';
import { createColumnHelper } from '@tanstack/react-table';
import type { DataTableFeatures } from '@/components/data-table/DataTable';
import { Link } from '@tanstack/react-router';
import { Button, buttonVariants, Ltr, StatusChip, t, teacherLabel } from '@ab/web-kit';
import { TeacherLoad } from './TeacherLoad';
import { TeacherNameCell } from './TeacherNameCell';
import type { Teacher, TeacherListRow } from '@ab/shared';

const col = createColumnHelper<DataTableFeatures, TeacherListRow>();

interface Handlers {
  onEdit: (teacher: Teacher) => void;
  onOpen: (teacherId: string) => void;
}

const text = { kind: 'text' } as const;
const programOptions = () => PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] }));
const statusOptions = () =>
  TEACHER_STATUSES.map((st) => ({ value: st, label: t.enums.teacherStatus[st] }));

const nameColumn = (onOpen: Handlers['onOpen']) =>
  col.accessor('display_name_ar', {
    header: () => t.teachers.displayNameAr,
    cell: (c) => <TeacherNameCell teacher={c.row.original} onOpen={onOpen} />,
    meta: {
      className: 'max-sm:order-1 max-sm:flex-[1_1_60%]',
      sortKey: 'name',
      filter: text,
      filterKey: 'name',
    },
  });

const programsColumn = () =>
  col.accessor('programs', {
    header: () => t.teachers.programs,
    cell: (c) =>
      c
        .getValue()
        .map((p) => t.enums.program[p])
        .join(t.common.listSeparator),
    meta: {
      className: 'max-sm:order-3 max-sm:text-xs max-sm:text-ink-3',
      sortKey: 'programs',
      filter: { kind: 'select', options: programOptions() },
    },
  });

const phoneColumn = () =>
  col.accessor('phone_e164', {
    header: () => t.teachers.phone,
    cell: (c) => {
      const phone = c.getValue();
      return phone && <Ltr className="text-ink-2">{formatPhone(phone)}</Ltr>;
    },
    meta: {
      className: 'max-sm:order-4 max-sm:text-xs',
      sortKey: 'phone',
      filter: text,
      filterKey: 'phone',
    },
  });

const loadColumn = () =>
  col.accessor('max_students', {
    header: () => t.teachers.load,
    cell: (c) => <TeacherLoad teacher={c.row.original} />,
    meta: { className: 'max-sm:order-4 max-sm:basis-full', sortKey: 'max_students' },
  });

const statusColumn = () =>
  col.accessor('status', {
    header: () => t.teachers.status,
    cell: (c) => (
      <StatusChip
        {...teacherStatusStyle[c.getValue()]}
        label={t.enums.teacherStatus[c.getValue()]}
      />
    ),
    meta: {
      className: 'max-sm:order-2',
      sortKey: 'status',
      filter: { kind: 'select', options: statusOptions() },
    },
  });

const actionsColumn = (onEdit: Handlers['onEdit']) =>
  col.display({
    id: 'actions',
    header: () => t.common.actions,
    meta: { className: 'w-px text-end max-sm:order-5 max-sm:ms-auto', headClassName: 'text-end' },
    cell: (c) => (
      <div className="flex justify-end gap-1.5">
        <Link
          to="/admin/teachers/$teacherId/earnings"
          params={{ teacherId: c.row.original.id }}
          className={buttonVariants({ variant: 'ghost', size: 'sm' })}
          aria-label={`${t.earnings.open} ${teacherLabel(c.row.original)}`}
          onClick={(e) => e.stopPropagation()}
        >
          {t.earnings.open}
        </Link>
        <Button
          variant="secondary"
          size="sm"
          aria-label={`${t.common.edit} ${teacherLabel(c.row.original)}`}
          onClick={(e) => {
            e.stopPropagation();
            onEdit(c.row.original);
          }}
        >
          {t.common.edit}
        </Button>
      </div>
    ),
  });

/** Every data column sorts server-side (R-TCH-01, R-NFR-08); the counts are not sortable. */
export function teacherColumns({ onEdit, onOpen }: Handlers) {
  return col.columns([
    nameColumn(onOpen),
    programsColumn(),
    phoneColumn(),
    loadColumn(),
    statusColumn(),
    actionsColumn(onEdit),
  ]);
}
