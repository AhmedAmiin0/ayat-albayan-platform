import { isNotSubscribed, type TEACHER_SORT_KEYS, type TeacherStudentCounts } from '@ab/shared';
import type { Program, StudentStatus, TeacherStatus } from '@ab/catalog';
import { searchDigits, type ListSort } from '@ab/core';
import type { SortSpec } from '@/common/db/list-sort';
import { ilikeContains } from '@/common/db/or-filter';
import type { PageQuery } from '@/common/http/http';

type TeacherSortKey = (typeof TEACHER_SORT_KEYS)[number];

/** GET /teachers query (R-TCH-01, R-NFR-08): search, column filters, allowlisted sort. */
export type TeacherListQuery = PageQuery &
  ListSort<TeacherSortKey> & {
    search?: string | undefined;
    name?: string | undefined;
    phone?: string | undefined;
    programs?: Program | undefined;
    status?: TeacherStatus | undefined;
  };

/** Sort key → teachers column; the Arabic name is the default order (`id` breaks ties after it). */
export const TEACHER_SORT: SortSpec<TeacherSortKey> = {
  columns: {
    name: { column: 'display_name_ar' },
    programs: { column: 'programs' },
    phone: { column: 'phone_e164', nullsFirst: false },
    max_students: { column: 'max_students' },
    status: { column: 'status' },
  },
  fallback: [{ column: 'display_name_ar', ascending: true }],
};

interface TeacherFilterable<Q> {
  ilike(column: string, pattern: string): Q;
  eq(column: string, value: string): Q;
  contains(column: string, value: string[]): Q;
}

/** Name «contains», phone digits in any format «contains», one program among hers, status. */
export function applyTeacherFilters<Q extends TeacherFilterable<Q>>(
  query: Q,
  f: TeacherListQuery,
): Q {
  let q = query;
  if (f.name) q = q.ilike('display_name_ar', ilikeContains(f.name));
  if (f.phone) q = q.ilike('phone_e164', ilikeContains(searchDigits(f.phone) || f.phone));
  if (f.programs) q = q.contains('programs', [f.programs]);
  if (f.status) q = q.eq('status', f.status);
  return q;
}

const counted = (status: StudentStatus): boolean => status === 'active' || isNotSubscribed(status);

/** Active, and not yet subscribed (new, trial, pending_subscription); others ignored. */
export function tallyKinds(
  rows: readonly { teacher_id: string | null; status: StudentStatus }[],
): Map<string, TeacherStudentCounts> {
  const out = new Map<string, TeacherStudentCounts>();
  for (const { teacher_id: id, status } of rows) {
    if (!id || !counted(status)) continue;
    const c = out.get(id) ?? { active_count: 0, trial_count: 0 };
    c[status === 'active' ? 'active_count' : 'trial_count'] += 1;
    out.set(id, c);
  }
  return out;
}
