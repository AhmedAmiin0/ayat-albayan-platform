import type { TeacherChatMode } from '@ab/settings';

/** The form: `number` '' = the chat line's usual number (number_id null). */
export interface TeacherChatDraft {
  mode: TeacherChatMode;
  number: string;
}
