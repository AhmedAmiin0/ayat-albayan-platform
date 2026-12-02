import type { MessageView } from '@ab/shared';
import { Button, t } from '@ab/web-kit';
import type { MessageActionsState } from '@/features/messaging/inbox/messages/components/MessageActions/MessageActions.types';

/** A handed-off row: mark it sent by hand, or take it back. */
export function HandedOff({ m, actions }: { m: MessageView; actions: MessageActionsState }) {
  const { asking, busy, manual, retry } = actions;
  if (!asking) return null;
  return (
    <div
      role="group"
      aria-label={t.messages.markSentManually}
      className="grid gap-2 text-xs text-ink-2"
    >
      <span>{t.messages.handedOff}</span>
      <span className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => manual.mutate(m.id)}>
          {t.messages.markSentManually}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => retry.mutate(m.id)}>
          {t.messages.undoHandOff}
        </Button>
      </span>
    </div>
  );
}
