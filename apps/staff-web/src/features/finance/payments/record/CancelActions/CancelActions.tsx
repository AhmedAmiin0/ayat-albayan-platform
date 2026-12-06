import { Button, t } from '@ab/web-kit';
import type { CancelActionsProps } from './CancelActions.types';

/** A money dialog's footer: close it, or send its form. */
export function CancelActions({ onClose, children }: CancelActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {t.common.cancel}
      </Button>
      {children}
    </>
  );
}
