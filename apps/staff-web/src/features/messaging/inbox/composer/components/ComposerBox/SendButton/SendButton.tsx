import { Button, Icon, IconButton, t } from '@ab/web-kit';
import { SEND_CLASS } from './send-button.helpers';
import type { SendButtonProps } from './SendButton.types';

/** The round send icon; a named action (a note's save, which sends nothing) is a text button. */
export function SendButton({ send }: SendButtonProps) {
  if (send.label) {
    return (
      <Button
        type="submit"
        size="sm"
        disabled={send.disabled}
        aria-busy={send.busy || undefined}
        className="ms-auto rounded-full"
      >
        {send.label}
      </Button>
    );
  }
  return (
    <IconButton
      type="submit"
      label={t.crm.inbox.composer.send}
      disabled={send.disabled}
      aria-busy={send.busy || undefined}
      className={SEND_CLASS}
    >
      <Icon name="send" className="size-5" />
    </IconButton>
  );
}
