import type { TeacherChatMode } from '@ab/settings';
import type { TeacherChatView } from '@ab/shared';

export interface TeacherChatFormProps {
  /** The saved state; the form starts from it (the parent keys it by the saved values). */
  view: TeacherChatView;
  /** settings.write: without it the choice is shown read-only. */
  canWrite: boolean;
  /** Permissions answered and settings.write missing: say why nothing can change. */
  readOnly: boolean;
  onNote: (message: string) => void;
  /** The page's held draft (null: none, the form shows the saved choice). */
  held: TeacherChatDraft | null;
  onHold: (draft: TeacherChatDraft | null) => void;
}

export interface TeacherChatDraft {
  mode: TeacherChatMode;
  /** '' = the usual number (number_id null). */
  numberId: string;
}
