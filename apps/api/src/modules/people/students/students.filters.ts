import { NO_TEACHER, type StudentListFilters, type StudentPackageFilter } from '@ab/shared';

/**
 * The few supabase-js filter methods the list uses. Every filter is a single eq/in/is on a column
 * of v_student_list, so none of them stacks a second or=() on top of the search's.
 */
export interface FilterableQuery<Q> {
  eq(column: string, value: string | boolean): Q;
  in(column: string, values: readonly string[]): Q;
  is(column: string, value: null): Q;
}

const PACKAGE_COLUMN: Record<StudentPackageFilter, [string, boolean]> = {
  active: ['has_package', true],
  none: ['has_package', false],
  low: ['low_balance', true],
  unpaid: ['package_unpaid', true],
};

type FilterStep = <Q extends FilterableQuery<Q>>(q: Q, f: StudentListFilters) => Q;

const byTeacher: FilterStep = (q, f) => {
  if (f.teacher === NO_TEACHER) return q.is('teacher_id', null);
  return f.teacher ? q.eq('teacher_id', f.teacher) : q;
};

/** In the order the list applies them; each one skips itself when its filter is unset. */
const STEPS: readonly FilterStep[] = [
  (q, f) => (f.status?.length ? q.in('status', f.status) : q),
  byTeacher,
  (q, f) => (f.program ? q.eq('program', f.program) : q),
  (q, f) => (f.package ? q.eq(...PACKAGE_COLUMN[f.package]) : q),
  (q, f) => (f.weekly ? q.eq('has_weekly', f.weekly === 'yes') : q),
  (q, f) => (f.tz ? q.eq('tz', f.tz) : q),
];

/** Applies the list filters (R-STU-01) to a v_student_list query; unset filters are skipped. */
export function applyStudentFilters<Q extends FilterableQuery<Q>>(
  query: Q,
  f: StudentListFilters,
): Q {
  return STEPS.reduce((q, step) => step(q, f), query);
}
