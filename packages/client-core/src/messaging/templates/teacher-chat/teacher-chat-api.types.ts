import type { TeacherChatSettings, TeacherChatView } from '@ab/shared';

export interface TeacherChatCalls {
  view: () => Promise<TeacherChatView>;
  save: (body: TeacherChatSettings) => Promise<TeacherChatView>;
}
