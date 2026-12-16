import { routeQuery, teacherChatCalls } from '@ab/client-core';
import { teacherChatRoutes, type TeacherChatSettings } from '@ab/shared';
import { call } from '@ab/web-kit';

/** GET /admin/teacher-chat: mode, number, enabled numbers, and whether WhatsApp can be set. */
export const teacherChatQuery = routeQuery(call, teacherChatRoutes.view, {});

/** PUT /admin/teacher-chat: mode and number in one request (the API also writes old switches). */
export const saveTeacherChat = (body: TeacherChatSettings) => teacherChatCalls(call).save(body);
