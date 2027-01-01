import type { ThreadView } from '@ab/shared';
import type { LeadNotice } from '@/features/messaging/inbox/lead/LeadPanel';

export interface SaveNumberProps {
  thread: ThreadView;
  /** The pane draws the words, so they outlive the button; null takes the last ones away. */
  onNotice: (notice: LeadNotice | null) => void;
}
