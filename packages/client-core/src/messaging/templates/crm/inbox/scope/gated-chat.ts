import type { CrmInboxConversation } from '@ab/shared';
import type { CrmChatLookup, CrmGatedChat, CrmOpenedChat } from './crm-inbox-scope.types';

const NONE: CrmGatedChat = { id: null, serverNow: null };

/**
 * A chat the gated list did not open (a search, a push, a link) is looked up by its thread key. A
 * preview looks nothing up: it shows only the chats opened from the list it previews.
 */
export const looksUpChat = ({ on, opened, preview, can }: CrmChatLookup): boolean =>
  on && opened === null && preview === undefined && can('inbox.read');

/** The conversation the list opened, else the one looked up. */
export const gatedChatOf = (
  opened: CrmOpenedChat | null,
  found: CrmInboxConversation | undefined,
): CrmGatedChat =>
  opened ?? (found ? { id: found.conversation_id, serverNow: found.server_now } : NONE);
