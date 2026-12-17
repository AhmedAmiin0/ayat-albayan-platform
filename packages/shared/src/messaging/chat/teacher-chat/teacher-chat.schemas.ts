import { numberPurposeSchema } from '@ab/catalog';
import { id } from '@ab/core';
import { teacherChatModeSchema } from '@ab/settings';
import { z } from 'zod';

/** PUT /admin/teacher-chat: the mode and the number teacher WhatsApp sends leave from. */
export const teacherChatSettingsSchema = z.object({
  mode: teacherChatModeSchema,
  number_id: id().nullable(),
});
export type TeacherChatSettings = z.infer<typeof teacherChatSettingsSchema>;

/** An enabled wa_numbers row the picker offers; legacy comms send from its purpose line. */
export const teacherChatNumberSchema = z.object({
  id: id(),
  label: z.string(),
  purpose: numberPurposeSchema,
});
export type TeacherChatNumber = z.infer<typeof teacherChatNumberSchema>;

/** GET and PUT /admin/teacher-chat; `ref_ready` false = WhatsApp mode cannot be set yet. */
export const teacherChatViewSchema = teacherChatSettingsSchema.extend({
  ref_ready: z.boolean(),
  numbers: z.array(teacherChatNumberSchema),
});
export type TeacherChatView = z.infer<typeof teacherChatViewSchema>;

/** The PUT's refusals, shown in words by the admin screens. */
export const TEACHER_CHAT_ERRORS = [
  'thread_ref_secret_missing',
  'number_not_found',
  'number_disabled',
] as const;
export const teacherChatErrorSchema = z.enum(TEACHER_CHAT_ERRORS);
export type TeacherChatError = z.infer<typeof teacherChatErrorSchema>;
