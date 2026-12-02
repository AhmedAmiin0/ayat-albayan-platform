import type { MessageView } from '@ab/shared';
import { buttonVariants, t } from '@ab/web-kit';
import { canSendByHand } from '@/features/messaging/inbox/messages/lib/message-notes';
import type { MessageActionsState } from '@/features/messaging/inbox/messages/components/MessageActions/MessageActions.types';

export function HandOffLink({
  m,
  onClick,
}: {
  m: MessageView;
  onClick: MessageActionsState['sendByHand'];
}) {
  if (!canSendByHand(m) || !m.click_to_chat) return null;
  return (
    <a
      href={m.click_to_chat}
      target="_blank"
      rel="noreferrer"
      onClick={onClick}
      className={buttonVariants({ variant: 'ghost', size: 'sm' })}
    >
      {t.messages.clickToChat}
    </a>
  );
}
