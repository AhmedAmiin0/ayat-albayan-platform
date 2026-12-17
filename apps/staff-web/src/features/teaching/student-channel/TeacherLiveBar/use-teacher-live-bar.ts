import { namedRunning, teacherRunningLessonsQueryOptions } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, useElapsedSince } from '@ab/web-kit';
import { useOpenLesson } from '@/features/teaching/student-channel/use-open-lesson';
import type { TeacherLiveBarProps, TeacherLiveBarView } from './TeacherLiveBar.types';

/**
 * Her running lessons still offered, named from the list's rows, minus the open thread's student
 * (her own banner shows there). The read is refreshed by any lesson card she may read (the list
 * page's card socket), never polled.
 */
export function useTeacherLiveBar({ rows, selected }: TeacherLiveBarProps): TeacherLiveBarView {
  const running = useQuery(teacherRunningLessonsQueryOptions(call));
  const elapsedMs = useElapsedSince(running.dataUpdatedAt);
  const listed = rows.filter((r) => r.student_id !== selected);
  return {
    items: namedRunning(running.data, listed, elapsedMs),
    at: { serverNow: running.data?.server_now ?? '', elapsedMs },
    join: useOpenLesson(),
  };
}
