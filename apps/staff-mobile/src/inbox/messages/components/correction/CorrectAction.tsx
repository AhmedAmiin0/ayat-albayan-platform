import type { MessageView } from '@ab/shared';
import { HoldMenuItem, t } from '@ab/mobile-kit';
import { EditIcon } from '@/inbox/shared/chat-icons';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';

interface CorrectActionProps {
  message: MessageView;
  onClose: () => void;
}

/** WhatsApp cannot edit a sent message, so the text goes as a new correction reply. */
export function CorrectAction({ message, onClose }: CorrectActionProps) {
  const { canSend, startEdit } = useChatActions();
  return (
    <HoldMenuItem
      label={t.inbox.correction.action}
      icon={EditIcon}
      disabled={!canSend}
      onPress={() => {
        startEdit(message);
        onClose();
      }}
    />
  );
}
