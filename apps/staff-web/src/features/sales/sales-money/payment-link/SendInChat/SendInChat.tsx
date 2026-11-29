import { Button, t } from '@ab/web-kit';
import type { SendInChatProps } from './SendInChat.types';
import { sendInChat } from './send-in-chat.helpers';

/** Puts the link's message into the chat's box; nothing is sent. */
export function SendInChat(props: SendInChatProps) {
  const send = sendInChat(props);
  if (!send.inChat) return null;
  return (
    <Button disabled={!send.canSend} onClick={send.insert}>
      {t.paymentLinks.sendInChat}
    </Button>
  );
}
