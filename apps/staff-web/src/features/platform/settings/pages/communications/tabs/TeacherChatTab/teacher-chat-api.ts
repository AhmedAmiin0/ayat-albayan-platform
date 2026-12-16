import { teacherChatCalls } from '@ab/client-core';
import type { TeacherChatSettings } from '@ab/shared';
import { queryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { teacherChatKeys } from '@/features/platform/keys';

const calls = teacherChatCalls(call);

/** GET /admin/teacher-chat: mode, number, enabled numbers, and whether WhatsApp can be set. */
export const teacherChatQuery = queryOptions({
  queryKey: teacherChatKeys.view(),
  queryFn: () => calls.view(),
});

/** PUT /admin/teacher-chat: mode and number in one request (the API also writes old switches). */
export const saveTeacherChat = (body: TeacherChatSettings) => calls.save(body);
