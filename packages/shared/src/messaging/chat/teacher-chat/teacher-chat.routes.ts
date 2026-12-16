import { defineRoute } from '@ab/core';
import { teacherChatSettingsSchema, teacherChatViewSchema } from './teacher-chat.schemas';

/** docs/71 Part 2: how teachers talk to families, and from which number. */
export const teacherChatRoutes = {
  view: defineRoute({
    method: 'GET',
    path: '/admin/teacher-chat',
    response: teacherChatViewSchema,
    permissions: ['settings.read'],
    tags: ['settings'],
  }),
  /**
   * 200; also turns the two old teacher page switches to match the mode. 409
   * thread_ref_secret_missing (WhatsApp without the ref secret), number_not_found, number_disabled.
   */
  save: defineRoute({
    method: 'PUT',
    path: '/admin/teacher-chat',
    body: teacherChatSettingsSchema,
    response: teacherChatViewSchema,
    permissions: ['settings.write'],
    tags: ['settings'],
  }),
};
