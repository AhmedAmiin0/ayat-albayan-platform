import type { ThreadView } from '@ab/shared';
import type { ReactNode } from 'react';
import { BubbleActionsContext, ChatActionsContext } from '@/inbox/thread/hooks/chat-actions';
import { CopySheet } from '@/inbox/messages/copy-download/CopySheet';
import { ForwardSheet } from './ForwardSheet';
import { MessageMenu } from '@/inbox/messages/components/MessageMenu';
import { FailedSheet } from '@/inbox/messages/resend/FailedSheet';
import { ReactorsSheet } from '@/inbox/messages/reactions/ReactorsSheet';
import { EmojiSheet } from '@/inbox/composer/emoji/EmojiSheet';
import { ChatSearchProvider } from '@/inbox/thread/search';
import { useChatActionsState } from './use-chat-actions-state';

export interface ChatActionsProviderProps {
  phone: string;
  thread: ThreadView | null;
  children: ReactNode;
}

/** State lives with the chat screen; the shared sheets are drawn once here, not per bubble. */
export function ChatActionsProvider({ phone, thread, children }: ChatActionsProviderProps) {
  const { sheets, bubble, value, threadName } = useChatActionsState(phone, thread);
  const { menu, forward, copy, reactors, emojiFor, failed, say } = sheets;
  const removable = reactors !== null && value.reactable(reactors);
  return (
    <ChatActionsContext value={value}>
      <BubbleActionsContext value={bubble}>
        <ChatSearchProvider phone={phone}>{children}</ChatSearchProvider>
      </BubbleActionsContext>
      <MessageMenu
        message={menu?.m ?? null}
        at={menu?.at ?? null}
        phone={phone}
        onClose={() => sheets.setMenu(null)}
        onMoreEmoji={sheets.setEmojiFor}
      />
      <ForwardSheet phone={phone} message={forward} onClose={() => sheets.setForward(null)} />
      <CopySheet request={copy} onClose={() => sheets.setCopy(null)} />
      <FailedSheet
        phone={phone}
        message={failed}
        onClose={() => sheets.setFailed(null)}
        onError={(text) => say({ text })}
      />
      <ReactorsSheet
        message={reactors}
        contact={threadName}
        onRemove={removable ? (m) => value.react(m, null) : undefined}
        onClose={() => sheets.setReactors(null)}
      />
      <EmojiSheet
        visible={emojiFor !== null}
        onPick={(e) => {
          if (emojiFor) value.react(emojiFor, e);
          sheets.setEmojiFor(null);
        }}
        onClose={() => sheets.setEmojiFor(null)}
      />
    </ChatActionsContext>
  );
}
