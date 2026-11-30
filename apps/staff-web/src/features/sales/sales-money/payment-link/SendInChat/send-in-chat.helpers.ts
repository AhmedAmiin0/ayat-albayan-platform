import { fillComposer, getDraft, keptFailed, setDraft } from '@/features/messaging/inbox';
import type { SendInChatProps } from './SendInChat.types';

export function sendInChat({ chat, text, onSent }: SendInChatProps) {
  return {
    inChat: chat !== null,
    canSend: chat?.canSend ?? false,
    insert: () => {
      if (!chat) return;
      const now = getDraft(chat.phone);
      // An unconfirmed send keeps its id for the box's retry (docs/44 BUG7).
      setDraft(chat.phone, { text: fillComposer(now.text, text), failed: keptFailed(now.failed) });
      onSent();
    },
  };
}
