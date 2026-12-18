import { staffMaySend, currentServerNow, useServerNow } from '@ab/client-core';
import { canReact, type MessageView, type ThreadView } from '@ab/shared';
import { type ReactNode, useMemo, useState } from 'react';
import {
  BubbleActionsContext,
  type BubbleChatActions,
  type ChatActions,
  ChatActionsContext,
  type ChatNoticeValue,
} from '@/inbox/thread/hooks/chat-actions';
import { CopySheet } from '@/inbox/messages/copy-download/CopySheet';
import { ForwardSheet } from './ForwardSheet';
import type { CopyRequest } from '@/inbox/messages/copy-download/chat-tools';
import { MessageMenu } from '@/inbox/messages/components/MessageMenu';
import { FailedSheet } from '@/inbox/messages/resend/FailedSheet';
import { ReactorsSheet } from '@/inbox/messages/reactions/ReactorsSheet';
import { useReact } from '@/inbox/messages/reactions/use-react';
import { EmojiSheet } from '@/inbox/composer/emoji/EmojiSheet';
import { isOwnThread, useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { sendState } from '@/inbox/thread/hooks/chat-window';
import { contactName } from '@/inbox/thread/hooks/forward-text';
import { ChatSearchProvider } from '@/inbox/thread/search';
import { useComposeTarget } from '@/inbox/composer/edit/use-compose-target';
import { useSelectionScope } from '@/inbox/thread/select';

export interface ChatActionsProviderProps {
  phone: string;
  thread: ThreadView | null;
  children: ReactNode;
}

/** State lives with the chat screen; the shared sheets are drawn once here, not per bubble. */
export function ChatActionsProvider({ phone, thread, children }: ChatActionsProviderProps) {
  const mode = useThreadMode();
  useSelectionScope(phone);
  // At most one of reply or correction.
  const target = useComposeTarget(phone);
  const { setReply } = target;
  const [menu, setMenu] = useState<{ m: MessageView; at: number | null } | null>(null);
  const [forward, setForward] = useState<readonly MessageView[] | null>(null);
  const [copy, setCopy] = useState<CopyRequest | null>(null);
  const [notice, say] = useState<ChatNoticeValue | null>(null);
  const [reactors, setReactors] = useState<MessageView | null>(null);
  const [emojiFor, setEmojiFor] = useState<MessageView | null>(null);
  const [failed, setFailed] = useState<MessageView | null>(null);
  const { mutate: reactNow } = useReact(phone, (text) => say({ text }));
  const own = isOwnThread(mode, thread);
  const now = useServerNow();
  const chat = sendState(thread, now);
  // Reply follows the text rule; a reaction keeps the window.
  const canSend = !own && staffMaySend(chat, mode.kind !== 'teacher');
  const windowOpen = !own && chat.open;
  const enabled = mode.kind === 'admin';
  const threadName = contactName(thread, phone, mode.kind === 'teacher');
  const reactableNow = thread?.reactable;
  // The bubbles' value changes only with mode, window, name or reactions, avoiding rerenders.
  const bubble = useMemo<BubbleChatActions>(
    () => ({
      enabled,
      canSend,
      setReply,
      threadName,
      openMenu: (m, at) => setMenu({ m, at: at ?? null }),
      openForward: (m) => setForward([m]),
      showCopy: setCopy,
      // The window as of now (windowOpen), not as of the last fetch.
      reactable: (m) =>
        enabled &&
        windowOpen &&
        canReact(m, { reactable: reactableNow, session_open: true }, currentServerNow()),
      react: (m, emoji) => reactNow({ message: m, emoji }),
      openReactors: setReactors,
      openFailed: setFailed,
    }),
    [enabled, canSend, setReply, windowOpen, threadName, reactableNow, reactNow],
  );
  const value = useMemo<ChatActions>(
    () => ({ ...bubble, ...target, notice, say, forwardMany: setForward }),
    [bubble, target, notice],
  );
  const removable = reactors !== null && value.reactable(reactors);
  return (
    <ChatActionsContext.Provider value={value}>
      <BubbleActionsContext.Provider value={bubble}>
        <ChatSearchProvider phone={phone}>{children}</ChatSearchProvider>
      </BubbleActionsContext.Provider>
      <MessageMenu
        message={menu?.m ?? null}
        at={menu?.at ?? null}
        phone={phone}
        onClose={() => setMenu(null)}
        onMoreEmoji={setEmojiFor}
      />
      <ForwardSheet phone={phone} messages={forward} onClose={() => setForward(null)} />
      <CopySheet request={copy} onClose={() => setCopy(null)} />
      <FailedSheet
        phone={phone}
        message={failed}
        onClose={() => setFailed(null)}
        onError={(text) => say({ text })}
      />
      <ReactorsSheet
        message={reactors}
        contact={threadName}
        onRemove={removable ? (m) => value.react(m, null) : undefined}
        onClose={() => setReactors(null)}
      />
      <EmojiSheet
        visible={emojiFor !== null}
        onPick={(e) => {
          if (emojiFor) value.react(emojiFor, e);
          setEmojiFor(null);
        }}
        onClose={() => setEmojiFor(null)}
      />
    </ChatActionsContext.Provider>
  );
}
