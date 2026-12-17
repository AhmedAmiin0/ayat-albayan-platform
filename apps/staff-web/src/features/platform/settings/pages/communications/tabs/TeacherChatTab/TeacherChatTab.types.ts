import type { TeacherChatDraft } from './TeacherChatForm';

export interface TeacherChatTabProps {
  /** The page's toast: a save says so there. */
  onNote: (message: string) => void;
  /** The unsaved choice, held by the page so it outlives a tab switch; null when none. */
  draft: TeacherChatDraft | null;
  onDraft: (draft: TeacherChatDraft | null) => void;
}
