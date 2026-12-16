import type { z } from 'zod';
import type { teacherChatModeSchema } from './teacher-chat';

export type TeacherChatMode = z.infer<typeof teacherChatModeSchema>;

export interface TeacherChatSwitches {
  teacher_chats_enabled: boolean;
  teacher_student_messages_enabled: boolean;
}
