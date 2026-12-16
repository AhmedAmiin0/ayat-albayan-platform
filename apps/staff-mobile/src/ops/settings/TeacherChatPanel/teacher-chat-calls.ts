import { teacherChatCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { teacherChatRoutes } from '@ab/shared';
import { queryOptions } from '@tanstack/react-query';

// GET needs settings.read, PUT settings.write; the API checks both.
export const teacherChat = teacherChatCalls(call);

export const teacherChatQuery = queryOptions({
  queryKey: teacherChatRoutes.view.key.all,
  queryFn: teacherChat.view,
});
