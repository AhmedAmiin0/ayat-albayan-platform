import type { TeacherChatView } from '@ab/shared';

export interface TeacherChatPanelState {
  view: TeacherChatView | undefined;
  loading: boolean;
  /** The read failed and nothing is cached. */
  failed: boolean;
  retry: () => void;
}
