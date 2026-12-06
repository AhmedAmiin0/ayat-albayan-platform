import { currentServerNow, staffMaySend, useServerNow } from '@ab/client-core';
import { canReact, type MessageView, type ThreadView } from '@ab/shared';
import { formatPhone } from '@ab/core';
import { useState } from 'react';
import { ltr } from '@ab/mobile-kit';
import type {
  BubbleChatActions,
  ChatActions,
  ChatNoticeValue,
} from '@/inbox/thread/hooks/chat-actions';
import type { CopyRequest } from '@/inbox/messages/copy-download/chat-tools';
import { useReact } from '@/inbox/messages/reactions/use-react';
import { isOwnThread, type ThreadMode, useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { sendState } from '@/inbox/thread/hooks/chat-window';
import { useComposeTarget } from '@/inbox/composer/edit/use-compose-target';

const nameOf = (thread: ThreadView | null, phone: string): string | null =>
  thread?.display_name ?? (phone ? ltr(formatPhone(phone)) : null);

/** Reply follows the text rule; a reaction keeps the window. */
function chatGate(mode: ThreadMode, thread: ThreadView | null, now: Date) {
  const own = isOwnThread(mode, thread);
  const chat = sendState(thread, now);
  return {
    canSend: !own && staffMaySend(chat, mode.kind !== 'teacher'),
    windowOpen: !own && chat.open,
  };
}

function useSheets() {
  const [menu, setMenu] = useState<{ m: MessageView; at: number | null } | null>(null);
  const [forward, setForward] = useState<MessageView | null>(null);
  const [copy, setCopy] = useState<CopyRequest | null>(null);
  const [notice, say] = useState<ChatNoticeValue | null>(null);
  const [reactors, setReactors] = useState<MessageView | null>(null);
  const [emojiFor, setEmojiFor] = useState<MessageView | null>(null);
  const [failed, setFailed] = useState<MessageView | null>(null);
  return {
    menu,
    setMenu,
    forward,
    setForward,
    copy,
    setCopy,
    notice,
    say,
    reactors,
    setReactors,
    emojiFor,
    setEmojiFor,
    failed,
    setFailed,
  };
}

/** The chat's actions and the sheets they open; the bubbles get the slice that rarely changes. */
export function useChatActionsState(phone: string, thread: ThreadView | null) {
  const mode = useThreadMode();
  // At most one of reply or correction.
  const target = useComposeTarget(phone);
  const sheets = useSheets();
  const { say, setMenu, setForward, setCopy, setReactors, setFailed } = sheets;
  const { setReply } = target;
  const reactableNow = thread?.reactable;
  const { mutate: reactNow } = useReact(phone, (text) => say({ text }));
  const { canSend, windowOpen } = chatGate(mode, thread, useServerNow());
  const enabled = mode.kind === 'admin';
  const threadName = nameOf(thread, phone);
  const bubble: BubbleChatActions = {
    enabled,
    canSend,
    setReply,
    threadName,
    openMenu: (m, at) => setMenu({ m, at: at ?? null }),
    openForward: setForward,
    showCopy: setCopy,
    // The window as of now (windowOpen), not as of the last fetch.
    reactable: (m) =>
      enabled &&
      windowOpen &&
      canReact(m, { reactable: reactableNow, session_open: true }, currentServerNow()),
    react: (m, emoji) => reactNow({ message: m, emoji }),
    openReactors: setReactors,
    openFailed: setFailed,
  };
  const value: ChatActions = { ...bubble, ...target, notice: sheets.notice, say };
  return { sheets, bubble, value, threadName };
}
