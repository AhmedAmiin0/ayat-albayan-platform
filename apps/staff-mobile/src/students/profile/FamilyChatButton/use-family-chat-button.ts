import { formatPhone } from '@ab/core';
import { ltr, t, useHolds } from '@ab/mobile-kit';
import { router } from 'expo-router';
import { inTree, useInChat, useTreeBase } from '@/core/nav/tree-base';
import { threadHref } from '@/inbox';

/** Opened above a chat, the chat is one back away; a link would stack it twice. */
export function useFamilyChatButton(phone: string) {
  const base = useTreeBase();
  const inChat = useInChat();
  const reads = useHolds('inbox.read');
  return {
    shown: reads && !inChat,
    label: `${t.sales.student.chat} ${ltr(formatPhone(phone))}`,
    open: () => router.push(inTree(base, threadHref(phone))),
  };
}
