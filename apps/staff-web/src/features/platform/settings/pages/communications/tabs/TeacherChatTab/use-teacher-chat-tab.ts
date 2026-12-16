import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { usePermissions } from '@ab/web-kit';
import { teacherChatQuery } from './teacher-chat-api';

export function useTeacherChatTab() {
  const { can, loaded } = usePermissions();
  const canWrite = can('settings.write');
  return {
    view: useQuery(teacherChatQuery),
    canWrite,
    // Said only once /auth/me answered, so a writer never sees it flash.
    readOnly: loaded && !canWrite,
    titleId: useId(),
  };
}
