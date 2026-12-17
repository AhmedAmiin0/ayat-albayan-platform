import { useQuery } from '@tanstack/react-query';
import { teacherChatQuery } from './teacher-chat-calls';
import type { TeacherChatPanelState } from './TeacherChatPanel.types';

export function useTeacherChatPanel(): TeacherChatPanelState {
  const query = useQuery(teacherChatQuery);
  return {
    view: query.data,
    loading: query.isPending,
    failed: !query.data && query.isError,
    retry: () => void query.refetch(),
  };
}
