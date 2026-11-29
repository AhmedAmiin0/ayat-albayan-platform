import type { UserRole } from '@ab/catalog';
import type { StudentRecordingFilters, StudentRecordingView } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, teacherLabel } from '@ab/web-kit';
import type { TeacherChoice } from './RecordingFiltersBar';
import { forbiddenList, shownPage } from './recording-format';
import { studentRecordingsQuery } from './recordings-api';
import { teacherOptionsQuery } from '@/features/people/students/api';

const R = t.studentRecordings;

/** Teachers to filter by: all for an admin, else those on the loaded page plus the chosen one. */
function choices(items: StudentRecordingView[], all: TeacherChoice[]): TeacherChoice[] {
  const seen = new Map(all.map((x) => [x.id, x.name]));
  for (const i of items) if (i.teacher) seen.set(i.teacher.id, teacherLabel(i.teacher));
  return [...seen].map(([id, name]) => ({ id, name }));
}

export function useStudentRecordings(studentId: string, role: UserRole) {
  const [filters, setFilters] = useState<StudentRecordingFilters>({});
  const [page, setPage] = useState(1);
  const list = useQuery(studentRecordingsQuery({ studentId, filters, page }));
  const teachers = useQuery({ ...teacherOptionsQuery, enabled: role === 'admin' });
  const all = (teachers.data ?? []).map((x) => ({ id: x.id, name: teacherLabel(x) }));
  const filtered = Object.values(filters).some(Boolean);
  const change = (next: StudentRecordingFilters) => {
    setFilters(next);
    setPage(1);
  };
  const teacherChoices = choices(list.data?.items ?? [], all);
  const emptyTitle = filtered ? R.emptyFiltered : R.empty;
  return {
    filters,
    change,
    list,
    setPage,
    teacherChoices,
    hidden: forbiddenList(list),
    shown: shownPage(list.data),
    emptyTitle,
  };
}
