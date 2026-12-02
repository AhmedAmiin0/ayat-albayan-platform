import { t } from '@ab/web-kit';
import type { MessageActionsState } from '@/features/messaging/inbox/messages/components/MessageActions/MessageActions.types';

export function RetryQueued({ actions }: { actions: MessageActionsState }) {
  if (!actions.retry.isSuccess || actions.asking) return null;
  return <p className="text-2xs text-ink-2">{t.messages.retryQueued}</p>;
}
