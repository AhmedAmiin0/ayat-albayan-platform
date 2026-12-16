import type { FilterPill } from '@ab/mobile-kit';
import type { TeacherChatMode } from '@ab/settings';
import type { TeacherChatView } from '@ab/shared';
import type { TeacherChatDraft } from '@/ops/settings/TeacherChatPanel/teacher-chat-form.types';

export interface TeacherChatFormProps {
  view: TeacherChatView;
}

export interface TeacherChatFormState {
  draft: TeacherChatDraft;
  modes: FilterPill<TeacherChatMode>[];
  numbers: FilterPill<string>[];
  /** The number picker shows for WhatsApp only: the app channel sends from no number. */
  picksNumber: boolean;
  /** The saved number is off or deleted: the usual one is picked in its place until Save. */
  staleNote: string | undefined;
  /** ref_ready false: why WhatsApp cannot be chosen. */
  refNote: string | undefined;
  canWrite: boolean;
  dirty: boolean;
  saving: boolean;
  error: string | undefined;
  saved: boolean;
  onMode: (mode: TeacherChatMode) => void;
  onNumber: (id: string) => void;
  onSave: () => void;
}
