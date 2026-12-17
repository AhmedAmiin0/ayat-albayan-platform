import { teacherRunningLessonsQueryOptions } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, useElapsedSince } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { useOpenLessonRoom } from '@/student-file/channel/lesson-live';
import type { TeacherLiveBarProps, TeacherLiveBarView } from './TeacherLiveBar.types';

/**
 * Her running lessons, named from the list's rows (a student no longer listed is left out). The
 * read is refreshed by a lesson card in an open chat (useChannelLive) and when the list mounts.
 */
export function useTeacherLiveBar({ rows }: TeacherLiveBarProps): TeacherLiveBarView {
  const running = useQuery(teacherRunningLessonsQueryOptions(call));
  const elapsedMs = useElapsedSince(running.dataUpdatedAt);
  const names = new Map(rows.map((r) => [r.student_id, r.student_name]));
  const items = (running.data?.items ?? []).flatMap((lesson) => {
    const name = names.get(lesson.student_id);
    return name === undefined ? [] : [{ lesson, name }];
  });
  const room = useOpenLessonRoom(
    (id) => items.find((i) => i.lesson.lesson_id === id)?.lesson.student_id,
  );
  return {
    items,
    at: { serverNow: running.data?.server_now ?? '', elapsedMs },
    tz: useViewerTz(),
    ...room,
  };
}
