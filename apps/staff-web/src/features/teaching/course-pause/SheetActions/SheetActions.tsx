import { Button, t } from '@ab/web-kit';
import type { SheetActionsProps } from './SheetActions.types';

/** A pause sheet's footer: close it, or send its form. */
export function SheetActions({ onClose, children }: SheetActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {t.common.cancel}
      </Button>
      {children}
    </>
  );
}
