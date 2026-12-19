import { Button, t } from '@ab/web-kit';
import type { SaveActionsProps } from './SaveActions.types';

/** Cancel and save at the foot of a library dialog; save waits while the write is on its way. */
export function SaveActions({ onCancel, onSave, busy }: SaveActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onCancel}>
        {t.common.cancel}
      </Button>
      <Button type="button" disabled={busy} aria-busy={busy} onClick={onSave}>
        {t.common.save}
      </Button>
    </>
  );
}
