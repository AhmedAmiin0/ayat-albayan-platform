import { boardStudents, type TeacherStudentKind } from '@ab/shared';
import { useState } from 'react';
import { usePullRefresh } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { useMyStudents } from '@/teacher/lib/students-queries';
import type { TeacherStudentsScreenState } from './TeacherStudentsScreen.types';

export function useTeacherStudentsScreen(): TeacherStudentsScreenState {
  const [kind, setKind] = useState<TeacherStudentKind>('subscribed');
  const list = useMyStudents(kind);
  // docs/48: the spinner only for her own pull, never a push refetch (no students poll).
  const pull = usePullRefresh(list.refetch);
  return {
    kind,
    setKind,
    // The API splits by kind; only current students show (docs/46 D4: never paused or churned).
    shown: list.data ? boardStudents(list.data, 'all') : undefined,
    loaded: list.data !== undefined,
    failed: list.isError,
    retry: () => void list.refetch(),
    refreshing: pull.refreshing,
    onRefresh: pull.onRefresh,
    tz: useViewerTz(),
  };
}
