import { useCrmChat } from './use-crm-chat';

/**
 * Today's chat pane asks two things: whether the chat has a conversation the viewer may see (so it
 * has a contact panel), and whether it is a preview (so no bubble action writes either).
 */
export function useCrmPane(thread: string): { open: boolean; preview: boolean } {
  const chat = useCrmChat(thread);
  return { open: chat.id !== null, preview: chat.as !== undefined };
}
