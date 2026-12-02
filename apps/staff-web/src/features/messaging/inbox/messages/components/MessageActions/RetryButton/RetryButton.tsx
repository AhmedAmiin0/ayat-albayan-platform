import type { MessageView } from '@ab/shared';
import { Button, t } from '@ab/web-kit';
import { canRetry } from '@/features/messaging/inbox/messages/lib/message-notes';
import type { MessageActionsState } from '@/features/messaging/inbox/messages/components/MessageActions/MessageActions.types';

export function RetryButton({ m, retry }: { m: MessageView; retry: MessageActionsState['retry'] }) {
  if (!canRetry(m)) return null;
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={retry.isPending}
      onClick={() => retry.mutate(m.id)}
    >
      {retry.isPending ? t.messages.retrying : t.messages.retry}
    </Button>
  );
}
