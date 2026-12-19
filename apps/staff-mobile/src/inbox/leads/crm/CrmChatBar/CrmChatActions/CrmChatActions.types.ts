import type { CrmSheet } from '@/inbox/leads/crm/CrmChatBar/CrmChatBar.types';

export interface CrmChatActionsProps {
  /** Which writes this viewer may make now (none in a preview). */
  may: { claim: boolean; assign: boolean; close: boolean; snooze: boolean; reopen: boolean };
  onClaim: () => void;
  onClose: () => void;
  onReopen: () => void;
  onSheet: (sheet: CrmSheet) => void;
}
