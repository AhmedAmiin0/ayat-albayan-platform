import { Button, t } from '@ab/web-kit';
import { fillComposer, getDraft, keptFailed, setDraft } from '@/features/messaging/inbox';
import type { SendInChatProps } from './SendInChat.types';

/** Puts the link's message into the chat's box; nothing is sent. */
export function SendInChat({ chat, text, onSent }: SendInChatProps) {
  if (!chat) return null;
  const insert = () => {
    const now = getDraft(chat.phone);
    // An unconfirmed send keeps its id for the box's retry (docs/44 BUG7).
    setDraft(chat.phone, { text: fillComposer(now.text, text), failed: keptFailed(now.failed) });
    onSent();
  };
  return (
    <Button disabled={!chat.canSend} onClick={insert}>
      {t.paymentLinks.sendInChat}
    </Button>
  );
}
