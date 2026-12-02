import type { MessageView } from '@ab/shared';
import { useMessageActions } from './use-message-actions';
import { RetryButton } from './RetryButton';
import { HandOffLink } from './HandOffLink';
import { HandedOff } from './HandedOff';
import { RetryQueued } from './RetryQueued';
import { ActionError } from './ActionError';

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
