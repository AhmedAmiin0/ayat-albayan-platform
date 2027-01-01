import { STUDENT_STATUSES } from '@ab/catalog';
import { pageWindow, searchDigits, type Page } from '@ab/core';
import type {
  StudentListFilters,
  StudentListItemView,
  StudentListQuery,
  StudentProfileView,
  StudentStatusCountsView,
} from '@ab/shared';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, pgError, rows } from '@/common/db/errors';
import { applySort } from '@/common/db/list-sort';
import { peopleErrors } from '@/modules/people/guardians';
import { applyStudentFilters } from '@/modules/people/students/students.filters';
import {
  studentNameOrCodeFilter,
  studentPhoneOrCodeFilter,
  toListItem,
  toProfile,
  type StudentListRow,
} from '@/modules/people/students/students.mapper';
import { applyStudentColumnFilters, STUDENT_SORT } from '@/modules/people/students/students.sort';

// One literal each: supabase-js infers the row type from the select string.
const LIST_COLUMNS = `id, code, name, status, program, tz, created_at, package_remaining, has_weekly, guardian:guardians!inner(name, phone_e164), teacher:teachers(display_name_ar)`;
const PROFILE_COLUMNS = `*, guardian:guardians!inner(id, name, phone_e164, students(id, code, name, status), phones:guardian_phones(phone_e164, is_primary)), teacher:teachers(id, display_name_ar, display_name_en, meeting_link, meeting_mode)`;

/** What GET /students asks of the table; `codes`: only these students. */
export type StudentPageQuery = Omit<StudentListQuery, 'woman'> & {
  codes?: readonly string[] | undefined;
};

/** The staff's reads of students (R-STU-01, R-STU-04, R-STU-05, R-NFR-08). */
@Injectable()
export class StudentReadsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * Paginated list (v_student_list), searchable by name / code / guardian phone and filtered by
   * status, teacher, program, package, weekly lesson, tz (R-STU-01), the column text filters and
   * an allowlisted sort, newest first by default (R-NFR-08).
   */
  async page({ codes, ...q }: StudentPageQuery): Promise<Page<StudentListItemView>> {
    const base = this.db.from('v_student_list').select(LIST_COLUMNS, { count: 'exact' });
    const filtered = applyStudentColumnFilters(applyStudentFilters(base, q), q);
    let query = applySort(codes ? filtered.in('code', codes) : filtered, q, STUDENT_SORT);
    const search = await this.searchFilter(q.search);
    if (search) query = query.or(search);
    const { from, to } = pageWindow(q);
    // The view's columns read as nullable; the base columns (and has_weekly's exists) never are.
    const { data, error, count } = await query
      .range(from, to)
      .overrideTypes<StudentListRow[], { merge: false }>();
    if (error) throw pgError(error, peopleErrors());
    const tests = await this.testStudents(data.map((r) => r.id));
    const items = data.map((r) => toListItem({ ...r, is_test: tests.has(r.id) }));
    return { items, total: count ?? 0, page: q.page, pageSize: q.pageSize };
  }

  /** Counts per status under the other filters. */
  async countByStatus(f: Omit<StudentListFilters, 'woman'>): Promise<StudentStatusCountsView> {
    const rest: StudentListFilters = { ...f, status: undefined };
    const counts = await Promise.all(
      STUDENT_STATUSES.map(async (status) => {
        const base = this.db.from('v_student_list').select('id', { count: 'exact', head: true });
        const { error, count } = await applyStudentFilters(base, rest).eq('status', status);
        if (error) throw pgError(error, peopleErrors());
        return [status, count ?? 0] as const;
      }),
    );
    return Object.fromEntries(counts) as StudentStatusCountsView;
  }

  /** Profile, family, siblings, teacher (R-STU-04/05); academyAuto: settings.meeting_link_auto. */
  async profile(id: string, academyAuto: boolean): Promise<StudentProfileView> {
    const data = maybe(
      await this.db
        .from('students')
        .select(PROFILE_COLUMNS)
        .eq('id', id)
        // The family's numbers only: a student's own number is not one.
        .is('guardian.phones.student_id', null)
        .maybeSingle(),
      peopleErrors(),
    );
    if (!data) throw new NotFoundException();
    return toProfile(data, academyAuto);
  }

  /** students.is_test (docs/56). */
  private async testStudents(ids: readonly string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const data = rows(
      await this.db.from('students').select('id').in('id', ids).eq('is_test', true),
      peopleErrors(),
    );
    return new Set(data.map((s) => s.id));
  }

  /**
   * Digits (searchDigits) → the students of guardians whose phone has them, or whose code has them
   * («0183» finds AB-0183); else the name or code.
   * ponytail: the first 100 matching guardians (the ids go into the URL); a digit run matching more
   * is not a real search.
   */
  private async searchFilter(term: string): Promise<string | null> {
    const digits = searchDigits(term);
    if (!digits) return studentNameOrCodeFilter(term);
    // Every family number, main and second (guardian_phones).
    const data = rows(
      await this.db
        .from('guardian_phones')
        .select('guardian_id')
        .ilike('phone_e164', `%${digits}%`)
        .limit(100),
      peopleErrors(),
    );
    return studentPhoneOrCodeFilter([...new Set(data.map((g) => g.guardian_id))], digits);
  }
}
