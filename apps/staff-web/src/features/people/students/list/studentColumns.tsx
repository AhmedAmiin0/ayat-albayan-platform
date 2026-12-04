import { formatPhone, readableName } from '@ab/core';
import { studentStatusStyle } from '@ab/money';
import { createColumnHelper } from '@tanstack/react-table';
import { hamishMeta, type DataTableFeatures } from '@/components/data-table/DataTable';
import { Ltr, StatusChip, t } from '@ab/web-kit';
import { pickColumn } from '@/features/people/assistants';
import type { PickColumn } from '@/features/people/assistants';
import { TestChip } from '@/features/people/test-accounts';
import { stacked } from './stacked-rows';
import { studentNote } from '@/features/people/students/profile/student-note';
import { StudentNote } from '@/features/people/students/profile/StudentNote';
import { StudentRowActions } from './StudentRowActions';
import { TeacherCell } from './TeacherCell';
import type { StudentListItem } from '@ab/shared';

const col = createColumnHelper<DataTableFeatures, StudentListItem>();
const quiet = (phone: string) => `text-xs text-ink-2 ${phone}`;
const text = { kind: 'text' } as const;

const codeColumn = col.accessor('code', {
  header: () => t.students.code,
  cell: (c) => <Ltr>{c.getValue() ?? '—'}</Ltr>,
  meta: { className: quiet(stacked.code), sortKey: 'code', filter: text },
});

const guardianColumn = col.accessor('guardian_name', {
  header: () => t.students.guardian,
  cell: (c) => (
    <>
      <span className="block">
        {readableName(c.getValue()) ?? t.students.family.noGuardianName}
      </span>
      <span className="block text-2xs text-ink-3">
        <Ltr>{formatPhone(c.row.original.guardian_phone)}</Ltr>
      </span>
    </>
  ),
  meta: { className: stacked.guardian, sortKey: 'guardian', filter: text, filterKey: 'guardian' },
});

const programColumn = col.accessor('program', {
  header: () => t.students.program,
  cell: (c) => t.enums.program[c.getValue()],
  meta: { className: quiet(stacked.program), sortKey: 'program' },
});

const statusColumn = col.accessor('status', {
  header: () => t.students.status,
  cell: (c) => (
    <StatusChip {...studentStatusStyle[c.getValue()]} label={t.enums.studentStatus[c.getValue()]} />
  ),
  meta: { className: stacked.status, sortKey: 'status' },
});

const hamishColumn = col.display({
  id: 'hamish',
  header: () => t.students.hamish,
  cell: (c) => <StudentNote text={studentNote(c.row.original)} />,
  meta: hamishMeta,
});

/** The name is a button: the keyboard / screen-reader path to the profile at every width. */
const nameColumn = (onOpen: (studentId: string) => void) =>
  col.accessor('name', {
    header: () => t.students.name,
    cell: (c) => (
      <>
        <button
          type="button"
          className="block cursor-pointer text-start font-semibold text-ink hover:underline max-sm:min-h-11"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(c.row.original.id);
          }}
        >
          {c.getValue()}
        </button>
        <TestChip when={c.row.original.is_test === true} className="mt-1" />
        <StudentNote
          text={studentNote(c.row.original)}
          className="mt-[3px] hidden text-2xs @max-[940px]:block"
        />
      </>
    ),
    meta: { className: stacked.name, sortKey: 'name', filter: text },
  });

const teacherColumn = (onOpen: (studentId: string) => void) =>
  col.accessor('teacher_name', {
    header: () => t.students.teacher,
    cell: (c) => <TeacherCell row={c.row.original} onOpen={onOpen} />,
    meta: { className: quiet(stacked.teacher), sortKey: 'teacher' },
  });

const actionsColumn = (onOpen: (studentId: string) => void) =>
  col.display({
    id: 'actions',
    header: () => <span className="sr-only">{t.common.actions}</span>,
    cell: (c) => <StudentRowActions row={c.row.original} onOpen={onOpen} />,
    meta: { className: `w-[1%] ${stacked.actions}` },
  });

/**
 * Students list columns (docs/07 §6 Data table, R-STU-01: the code is shown, never typed). Every
 * data column sorts server-side (`sortKey`, R-NFR-08); code, name and guardian have a column
 * filter, program / teacher / status are filtered by StudentFilterBar above the table. The
 * hamish note folds under the name when the page is 940px or narrower. The row click is for
 * pointers.
 */
export function studentColumns(onOpen: (studentId: string) => void, pick?: PickColumn) {
  return col.columns([
    ...(pick ? [pickColumn(pick)] : []),
    codeColumn,
    nameColumn(onOpen),
    guardianColumn,
    programColumn,
    teacherColumn(onOpen),
    statusColumn,
    actionsColumn(onOpen),
    hamishColumn,
  ]);
}
