import { splitByStatus, type StudentListKind } from '@ab/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { pushInTab } from '@/core/nav/back-within';
import { useSalesTeachers } from '@/sales/sales/lib/sales-api';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { studentDetailsHref, useTreeBase } from '@/core/nav/tree-base';
import type { TeacherTab } from './SalesTeacherScreen.types';

export function useSalesTeacherScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const list = useSalesTeachers();
  const [kind, setKind] = useState<StudentListKind>('active');
  const [tab, setTab] = useState<TeacherTab>('students');
  const base = useTreeBase();
  const teacher = list.data?.find((tc) => tc.id === id);
  return {
    cycle: useClockCycle(),
    tz: useViewerTz(),
    list,
    kind,
    setKind,
    tab,
    setTab,
    teacher,
    rows: teacher ? splitByStatus(teacher.students, kind) : [],
    back: () => router.back(),
    retry: () => void list.refetch(),
    openStudent: (studentId: string) => pushInTab(studentDetailsHref(base, studentId)),
  };
}
