import type { StudentStatus } from '@ab/catalog';
import type { DuplicateStudentBody, StudentRef } from '@ab/shared';
import { studentCalls, teachersFor, type TaughtChild } from '@ab/client-core';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { ApiError, call } from '@ab/web-kit';
import { sortFilterParams, type FilterSearch, type SortSearch } from '@/lib/list/list-search';
import { studentKeys } from '@/features/people/keys';
import { filterParams, type StudentsFilters } from './list/filters';

export const PAGE_SIZE = 20;

const students = studentCalls(call);

/** Invalidate this after any write. */
export const STUDENTS_KEY = studentKeys.all;

/** The list filters (R-STU-01), the column sort and text filters (R-NFR-08) of GET /students. */
export interface StudentListView {
  filters?: StudentsFilters;
  sort?: SortSearch;
  columns?: FilterSearch;
}

/** GET /students: search + page, and the filters / sort when given. */
export const studentListQuery = (search: string, page: number, view: StudentListView = {}) =>
  queryOptions({
    queryKey: studentKeys.list({
      search,
      page,
      ...view.filters,
      ...view.sort,
      columns: view.columns,
    }),
    queryFn: () =>
      students.list(
        Object.fromEntries([
          ['search', search],
          ['page', String(page)],
          ['pageSize', String(PAGE_SIZE)],
          ...filterParams(view.filters ?? {}),
          ...sortFilterParams(view.sort ?? {}, view.columns),
        ]),
      ),
    placeholderData: keepPreviousData,
  });

export type StatusCounts = Record<StudentStatus, number>;

/** Students per status under the other filters (status itself ignored), e.g. one teacher's. */
export const studentStatusCountsQuery = (filters: StudentsFilters) =>
  queryOptions({
    queryKey: studentKeys.statusCounts(filters),
    queryFn: () => students.statusCounts(Object.fromEntries(filterParams(filters))),
  });

export const studentQuery = (id: string) =>
  queryOptions({
    queryKey: studentKeys.detail(id),
    queryFn: () => students.get(id),
  });

export const teacherOptionsQuery = queryOptions({
  queryKey: studentKeys.teacherOptions(),
  queryFn: () => students.teacherOptions(),
  staleTime: 5 * 60_000,
});

/** Who may teach this child (R-OPEN): the answer follows the file, so it is never kept as fresh. */
export const teachersForQuery = (child: TaughtChild) => {
  const query = teachersFor(child);
  return queryOptions({
    queryKey: studentKeys.teachersFor(query),
    queryFn: () => students.teacherOptions(query),
  });
};

export const createStudent = students.create;

export const updateStudent = students.update;

/** `mergedId` is folded into `keptId`, which survives (R-STU-03). */
export const mergeStudents = students.merge;

/** Duplicate candidates from a 409 on create, else null. */
export function duplicateCandidates(error: unknown): StudentRef[] | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null;
  const body = error.body as Partial<DuplicateStudentBody> | null;
  return body?.message === 'duplicate_student' && body.candidates ? body.candidates : null;
}

/** 409 `status_changed`: the student's status moved since the client loaded it (R-STU-05). */
export function isStatusChanged(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.status !== 409) return false;
  const body = error.body as { code?: unknown } | null;
  return body?.code === 'status_changed';
}
