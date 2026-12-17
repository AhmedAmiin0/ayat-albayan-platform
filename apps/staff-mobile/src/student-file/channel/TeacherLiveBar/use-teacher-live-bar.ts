import { namedRunning, teacherRunningLessonsQueryOptions } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, useElapsedSince } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { useOpenLessonRoom } from '@/student-file/channel/lesson-live';
import type { TeacherLiveBarProps, TeacherLiveBarView } from './TeacherLiveBar.types';

/**
 * Her running lessons still offered, named from the list's rows; a join opens the room with that
 * chat. The list screen's card socket refreshes the read, never a poll.
 */
export function useTeacherLiveBar({ rows }: TeacherLiveBarProps): TeacherLiveBarView {
  const { data, dataUpdatedAt } = useQuery(teacherRunningLessonsQueryOptions(call));
  const elapsedMs = useElapsedSince(dataUpdatedAt);
  const items = namedRunning(data, rows, elapsedMs);
  const studentOf = (id: string) => items.find((i) => i.lesson.lesson_id === id)?.lesson.student_id;
  return {
    items,
    at: { serverNow: data?.server_now ?? '', elapsedMs },
    tz: useViewerTz(),
    ...useOpenLessonRoom(studentOf),
  };
}
