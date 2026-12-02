import { t } from '@ab/web-kit';
import type { MessageActionsState } from '@/features/messaging/inbox/messages/components/MessageActions/MessageActions.types';

export function ActionError({ actions }: { actions: MessageActionsState }) {
  if (!actions.failed) return null;
  return (
    <p role="alert" className="text-2xs text-danger">
      {actions.sending ? t.messages.alreadySending : t.common.error}
    </p>
  );
}
