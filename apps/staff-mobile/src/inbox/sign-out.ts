import { clearChatMemory } from './thread/anchor';
import { stopInboxStore } from './thread/local';
import { crmScope } from './leads/crm';

/**
 * Signed out: the chats' unsent drafts and a pending search ask (review 2026-10-29 #4), and the
 * phone's message store and the gated inbox's preview, wiped with the session (docs/43 43-7).
 */
export function clearInboxOnSignOut(): void {
  clearChatMemory();
  crmScope.getState().clear();
  void stopInboxStore();
}
