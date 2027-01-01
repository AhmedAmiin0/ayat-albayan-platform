import { formatPhone, readableName } from '@ab/core';
import { studentStatusStyle } from '@ab/money';
import { createColumnHelper } from '@tanstack/react-table';
import { hamishMeta, type DataTableFeatures } from '@/components/data-table/DataTable';
import { Ltr, StatusChip, t } from '@ab/web-kit';
import { pickColumn } from '@/features/people/assistants/students/pick-column';
import type { PickColumn } from '@/features/people/assistants/students/use-student-pick';
import { TestChip } from '@/features/people/test-accounts';
import { ChooseWoman, type GirlsColumn, ManLine } from './girls';
import { stacked, stackedGirls } from './stacked-rows';
import { studentNote } from '@/features/people/students/profile/student-note';
import { StudentNote } from '@/features/people/students/profile/StudentNote';
import { StudentRowActions } from './StudentRowActions';
import { TeacherCell } from './TeacherCell';
import type { StudentListItem } from '@ab/shared';

const col = createColumnHelper<DataTableFeatures, StudentListItem>();
const quiet = (phone: string) => `text-xs text-ink-2 ${phone}`;
const text = { kind: 'text' } as const;

/**
 * Students list columns (docs/07 §6 Data table, R-STU-01: the code is shown, never typed). Every
 * data column sorts server-side (`sortKey`, R-NFR-08); code, name and guardian have a column
 * filter, program / teacher / status are filtered by StudentFilterBar above the table. The
 * hamish note folds under the name when the page is 940px or narrower. The name is a button: the
 * keyboard / screen-reader path to the profile at every width (the row click is for pointers).
 * `girls`: the rows are girls who need a woman teacher (R-OPEN-02).
 */
export function studentColumns(
  onOpen: (studentId: string) => void,
  pick?: PickColumn,
  girls?: GirlsColumn,
) {
  const place = girls ? stackedGirls : stacked;
  return col.columns([
    ...(pick ? [pickColumn(pick)] : []),
    col.accessor('code', {
      header: () => t.students.code,
      cell: (c) => <Ltr>{c.getValue() ?? '—'}</Ltr>,
      meta: { className: quiet(place.code), sortKey: 'code', filter: text },
    }),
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
          {girls && <ManLine man={c.row.original.man_name} />}
          <TestChip when={c.row.original.is_test === true} className="mt-1" />
          <StudentNote
            text={studentNote(c.row.original)}
            className="mt-[3px] hidden text-2xs @max-[940px]:block"
          />
        </>
      ),
      meta: { className: place.name, sortKey: 'name', filter: text },
    }),
    col.accessor('guardian_name', {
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
      meta: {
        className: place.guardian,
        sortKey: 'guardian',
        filter: text,
        filterKey: 'guardian',
      },
    }),
    col.accessor('program', {
      header: () => t.students.program,
      cell: (c) => t.enums.program[c.getValue()],
      meta: { className: quiet(place.program), sortKey: 'program' },
    }),
    col.accessor('teacher_name', {
      header: () => t.students.teacher,
      // The rows of the list before stand in until the girls are read: only hers get the act.
      cell: (c) =>
        girls?.onChoose && c.row.original.man_name ? (
          <ChooseWoman girl={c.row.original} onChoose={girls.onChoose} />
        ) : (
          <TeacherCell row={c.row.original} onOpen={onOpen} />
        ),
      meta: { className: quiet(place.teacher), sortKey: 'teacher' },
    }),
    col.accessor('status', {
      header: () => t.students.status,
      cell: (c) => (
        <StatusChip
          {...studentStatusStyle[c.getValue()]}
          label={t.enums.studentStatus[c.getValue()]}
        />
      ),
      meta: { className: place.status, sortKey: 'status' },
    }),
    col.display({
      id: 'actions',
      header: () => <span className="sr-only">{t.common.actions}</span>,
      cell: (c) => <StudentRowActions row={c.row.original} onOpen={onOpen} />,
      meta: { className: `w-[1%] ${place.actions}` },
    }),
    col.display({
      id: 'hamish',
      header: () => t.students.hamish,
      cell: (c) => <StudentNote text={studentNote(c.row.original)} />,
      meta: hamishMeta,
    }),
  ]);
}
