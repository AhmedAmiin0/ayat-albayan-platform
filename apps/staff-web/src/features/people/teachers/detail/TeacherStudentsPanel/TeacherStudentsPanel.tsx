import { CURRENT_STUDENT_STATUSES } from '@ab/shared';
import { STUDENT_STATUSES, type StudentStatus } from '@ab/catalog';
import { Link } from '@tanstack/react-router';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, buttonVariants, FormAlert, Pager, t } from '@ab/web-kit';
import { StatusChips, type StatusCounts } from '@/features/people/students';
import { teacherStudentColumns } from '@/features/people/teachers/detail/teacher-student-columns';
import { useTeacherStudentsPanel } from './use-teacher-students-panel';

/** Default view: current students, not yet subscribed, subscribed, package ended (lessons run). */
export const CURRENT: readonly StudentStatus[] = CURRENT_STUDENT_STATUSES;

/** In enum order. */
export function statusSummary(counts: StatusCounts): string {
  return STUDENT_STATUSES.filter((s) => counts[s] > 0)
    .map((s) => `${counts[s]} ${t.enums.studentStatus[s]}`)
    .join(' · ');
}

/** Sorting and filtering are server-side (R-TCH-03, R-NFR-08); the state is local. */
export function TeacherStudentsPanel({ teacherId }: { teacherId: string }) {
  const { statuses, page, setPage, list, counts, toggle, all, showAll, table } =
    useTeacherStudentsPanel(teacherId);

  return (
    <section aria-labelledby="teacher-students-title" className="grid gap-3.5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="teacher-students-title" className="font-display text-xl font-bold">
          {t.teachers.studentsTitle}
        </h2>
        {counts.data && (
          <span className="text-sm text-ink-3 tabular-nums">{statusSummary(counts.data)}</span>
        )}
        <Link
          to="/admin/students"
          search={{ teacher: teacherId }}
          className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'ms-auto' })}
        >
          {t.teachers.studentsViewAll}
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <StatusChips value={statuses} onToggle={toggle} counts={counts.data} />
        <Button variant="secondary" size="sm" onClick={showAll}>
          {all ? t.teachers.studentsShowCurrent : t.teachers.studentsShowAll}
        </Button>
        {list.data && (
          <span className="ms-auto text-sm text-ink-3 tabular-nums">
            {t.students.count.replace('{n}', String(list.data.total))}
          </span>
        )}
      </div>
      {list.isError && <FormAlert>{t.common.error}</FormAlert>}
      <DataTable
        stacked
        columns={teacherStudentColumns}
        {...table}
        getRowId={(r) => r.id}
        emptyText={list.data ? t.teachers.studentsEmpty : t.common.loading}
      />
      {list.data && (
        <Pager page={page} total={list.data.total} pageSize={list.data.pageSize} onPage={setPage} />
      )}
    </section>
  );
}
