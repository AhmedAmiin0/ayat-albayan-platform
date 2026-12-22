import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';

export interface ContactChatsProps {
  chats: readonly ActionRow[];
  handles: readonly ActionRow[];
}
