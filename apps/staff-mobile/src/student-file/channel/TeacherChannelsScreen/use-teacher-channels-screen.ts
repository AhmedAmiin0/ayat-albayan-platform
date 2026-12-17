import { runningByStudent, teacherRunningLessonsQueryOptions } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call, useCardLive, useElapsedSince } from '@ab/mobile-kit';
import { useTeacherChannels } from '@/student-file/channel/channel-queries';
import type { TeacherChannelsScreenView } from './TeacherChannelsScreen.types';

/**
 * The chat list, her running lessons for the live pills, and the card socket that refreshes
 * both on a lesson's start or end in any of her chats (never a poll).
 */
export function useTeacherChannelsScreen(): TeacherChannelsScreenView {
  useCardLive();
  const list = useTeacherChannels();
  const running = useQuery(teacherRunningLessonsQueryOptions(call));
  const elapsedMs = useElapsedSince(running.dataUpdatedAt);
  return { list, rows: list.data ?? [], live: runningByStudent(running.data, elapsedMs) };
}
