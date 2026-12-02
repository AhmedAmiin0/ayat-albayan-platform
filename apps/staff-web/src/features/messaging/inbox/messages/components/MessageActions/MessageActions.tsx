import type { MessageView } from '@ab/shared';
import { Button, buttonVariants, t } from '@ab/web-kit';
import { canRetry, canSendByHand } from '@/features/messaging/inbox/messages/lib/message-notes';
import { useMessageActions } from './use-message-actions';

type Actions = ReturnType<typeof useMessageActions>;

function RetryButton({ m, retry }: { m: MessageView; retry: Actions['retry'] }) {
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

function HandOffLink({ m, onClick }: { m: MessageView; onClick: Actions['sendByHand'] }) {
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

/** A handed-off row: mark it sent by hand, or take it back. */
function HandedOff({ m, actions }: { m: MessageView; actions: Actions }) {
  if (!actions.asking) return null;
  const { busy, manual, retry } = actions;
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

function RetryQueued({ actions }: { actions: Actions }) {
  if (!actions.retry.isSuccess || actions.asking) return null;
  return <p className="text-2xs text-ink-2">{t.messages.retryQueued}</p>;
}

function ActionError({ actions }: { actions: Actions }) {
  if (!actions.failed) return null;
  return (
    <p role="alert" className="text-2xs text-danger">
      {actions.sending ? t.messages.alreadySending : t.common.error}
    </p>
  );
}

export function MessageActions({ message: m }: { message: MessageView }) {
  const actions = useMessageActions(m);
  return (
    <div className="mt-2 grid gap-2 border-t border-rule pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <RetryButton m={m} retry={actions.retry} />
        <HandOffLink m={m} onClick={actions.sendByHand} />
      </div>
      <HandedOff m={m} actions={actions} />
      <RetryQueued actions={actions} />
      <ActionError actions={actions} />
    </div>
  );
}
