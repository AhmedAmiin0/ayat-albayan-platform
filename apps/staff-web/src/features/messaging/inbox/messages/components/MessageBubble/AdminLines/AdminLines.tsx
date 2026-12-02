import type { MessageView } from '@ab/shared';
import { MessageActions } from '@/features/messaging/inbox/messages/components/MessageActions';
import {
  canRetry,
  canSendByHand,
  isHandedOff,
} from '@/features/messaging/inbox/messages/lib/message-notes';
import {
  hasWhatsAppLine,
  WhatsAppSendLine,
} from '@/features/messaging/inbox/messages/whatsapp-send';

/** The admin's send actions and the WhatsApp send line. */
export function AdminLines({ m, now }: { m: MessageView; now: Date }) {
  const sendable = canRetry(m) || canSendByHand(m) || isHandedOff(m);
  return (
    <>
      {sendable && <MessageActions message={m} />}
      {hasWhatsAppLine(m) && <WhatsAppSendLine message={m} now={now} />}
    </>
  );
}
