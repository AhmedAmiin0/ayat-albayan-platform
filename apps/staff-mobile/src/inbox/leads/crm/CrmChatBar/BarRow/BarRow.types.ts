import type { StatusChipProps } from '@ab/mobile-kit';
import type { BarItem, CrmSheet } from '@/inbox/leads/crm/CrmChatBar/CrmChatBar.types';

export interface BarRowProps {
  status: Pick<StatusChipProps, 'label' | 'tone' | 'glyph'>;
  /** Who has the chat, in one line; truncated here, whole in the actions sheet. */
  owner: string | null;
  /** The one write shown on the bar (take or reopen), if the viewer may make one. */
  primary: BarItem | null;
  /** The actions sheet has something to list. */
  more: boolean;
  /** A write is being sent: the primary takes no second tap. */
  busy: boolean;
  onSheet: (sheet: CrmSheet) => void;
}
