import type { BarItem } from '@/inbox/leads/crm/CrmChatBar/CrmChatBar.types';

export interface ActionsSheetProps {
  open: boolean;
  /** The bar's owner line in full: the bar truncates it. */
  owner: string | null;
  items: readonly BarItem[];
  onClose: () => void;
}
