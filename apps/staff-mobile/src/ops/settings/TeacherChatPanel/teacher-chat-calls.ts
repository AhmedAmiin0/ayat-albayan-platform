import { routeQuery, teacherChatCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { teacherChatRoutes } from '@ab/shared';

// GET needs settings.read, PUT settings.write; the API checks both.
export const teacherChat = teacherChatCalls(call);

export const teacherChatQuery = routeQuery(call, teacherChatRoutes.view, {});
