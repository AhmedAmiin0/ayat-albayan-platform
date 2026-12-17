import { runningByStudent, teacherRunningLessonsQueryOptions } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, teacherChannelsQuery, useCardLive, useElapsedSince, useViewerTz } from '@ab/web-kit';
import type {
  TeacherMessagesPageProps,
  TeacherMessagesPageView,
} from './TeacherMessagesPage.types';

/**
 * The chat list, her running lessons for the live pills, and the card socket that refreshes
 * both on a lesson's start or end in any of her chats (never a poll).
 */
export function useTeacherMessagesPage({
  studentId,
}: TeacherMessagesPageProps): TeacherMessagesPageView {
  useCardLive();
  const list = useQuery(teacherChannelsQuery);
  const running = useQuery(teacherRunningLessonsQueryOptions(call));
  const elapsedMs = useElapsedSince(running.dataUpdatedAt);
  const rows = list.data ?? [];
  return {
    tz: useViewerTz(),
    rows,
    picked: rows.some((r) => r.student_id === studentId) ? studentId : null,
    loading: list.isPending,
    failed: list.isError,
    empty: list.data?.length === 0,
    live: runningByStudent(running.data, elapsedMs),
  };
}
