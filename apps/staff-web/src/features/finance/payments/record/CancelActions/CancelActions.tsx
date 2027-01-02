import { Button, t } from '@ab/web-kit';
import type { CancelActionsProps } from './CancelActions.types';

/** A money dialog's footer: close it, or send its form. */
export function CancelActions({ onClose, busy, children }: CancelActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
        {t.common.cancel}
      </Button>
      {children}
    </>
  );
}
