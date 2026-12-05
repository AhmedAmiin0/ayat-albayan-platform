import { Button, t } from '@ab/web-kit';
import type { CancelActionsProps } from './CancelActions.types';

/** Keep it, propose another time when she may, or cancel. */
export function CancelActions({ canPropose, onPropose, onClose, children }: CancelActionsProps) {
  const w = t.teacherBoard;
  return (
    <>
      <Button type="button" variant="ghost" onClick={onClose}>
        {w.keep}
      </Button>
      {canPropose && (
        <Button type="button" variant="secondary" onClick={onPropose}>
          {w.suggestOther}
        </Button>
      )}
      {children}
    </>
  );
}
