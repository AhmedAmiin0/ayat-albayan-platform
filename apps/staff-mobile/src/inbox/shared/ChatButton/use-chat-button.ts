import { useHolds } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { inTree, useInChat, useTreeBase } from '@/core/nav/tree-base';
import { threadHref } from '@/inbox/thread/hooks/thread-cache';
import type { ChatButtonProps, ChatButtonState } from './ChatButton.types';

type Input = Pick<ChatButtonProps, 'phone' | 'onLeave'>;

/** Opened above a chat, the chat is one back away; a link would stack it twice. */
export function useChatButton({ phone, onLeave }: Input): ChatButtonState {
  const base = useTreeBase();
  const inChat = useInChat();
  const reads = useHolds('inbox.read');
  return {
    shown: Boolean(phone) && reads && !inChat,
    open: () => {
      onLeave?.();
      router.push(inTree(base, threadHref(phone ?? '')));
    },
  };
}
