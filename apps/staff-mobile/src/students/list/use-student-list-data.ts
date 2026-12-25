import { studentCalls, teachersForQuery, type ListParams } from '@ab/client-core';
import type { StudentListItemView, StudentListPageView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { studentKeys } from '@/core/lib/keys';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { countParams, type StudentFilters } from './student-filters';

const students = studentCalls(call);

/**
 * GET /students/status-counts: students per status under the other filters, for the pill counts.
 * It cannot count within the girls' filter, so nobody asks while that one is on.
 */
export const useStatusCounts = (filters: StudentFilters) =>
  useQuery({
    queryKey: studentKeys.statusCounts(countParams(filters)),
    queryFn: () => students.statusCounts(countParams(filters)),
    enabled: filters.woman === '',
  });

/** GET /students/teacher-options: every active teacher, loaded when the panel opens. */
export const useTeacherOptions = (enabled: boolean) =>
  useQuery({ ...teachersForQuery(call), enabled });

/** GET /students page by page through its route, so each answer is parsed (R-STU-01, R-MOB-02). */
export const useStudentList = (params: ListParams, pageSize = 25) =>
  usePagedList<StudentListItemView, StudentListPageView>({
    path: '/students',
    params,
    pageSize,
    read: (at, signal) => students.list({ ...params, ...at }, signal),
  });
