import { z } from 'zod';
import type { SettingDef } from '../../defs';

/** docs/71 Part 2: the teacher talks to families in the app channel or on WhatsApp. */
export const TEACHER_CHAT_MODES = ['app', 'whatsapp'] as const;
export const teacherChatModeSchema = z.enum(TEACHER_CHAT_MODES);
export type TeacherChatMode = z.infer<typeof teacherChatModeSchema>;

const owned = {
  module: 'teacher_pages', group: 'teachers', ownedBy: 'teacher_chat',
  form: false, patch: false,
} as const;

/** Written only by PUT /admin/teacher-chat, which also sets the page switches old bundles read. */
export const TEACHER_CHAT_SETTINGS = {
  teacher_student_chat_mode: {
    ...owned, public: true, type: 'enum', default: 'app', options: TEACHER_CHAT_MODES,
    labelKey: 'settings.teacherStudentChatMode', hintKey: 'settings.hints.teacherStudentChatMode',
  },
  /** A wa_numbers id; empty = the chat line's usual number. */
  teacher_chat_number_id: {
    ...owned, type: 'string', default: '', minLength: 0, maxLength: 36,
    labelKey: 'settings.teacherChatNumberId', hintKey: 'settings.hints.teacherChatNumberId',
  },
} as const satisfies Record<string, SettingDef>;

export const TEACHER_CHAT_KEYS = [
  'teacher_student_chat_mode',
  'teacher_chat_number_id',
] as const satisfies readonly (keyof typeof TEACHER_CHAT_SETTINGS)[];

interface TeacherChatSwitches {
  teacher_chats_enabled: boolean;
  teacher_student_messages_enabled: boolean;
}

/** Old phone bundles read these two switches; a mode save writes both (whatsapp: chats on). */
export const teacherChatSwitches = (mode: TeacherChatMode): TeacherChatSwitches => ({
  teacher_chats_enabled: mode === 'whatsapp',
  teacher_student_messages_enabled: mode === 'app',
});
