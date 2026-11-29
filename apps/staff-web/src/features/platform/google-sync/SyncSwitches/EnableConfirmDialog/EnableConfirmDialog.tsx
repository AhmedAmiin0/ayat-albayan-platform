import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { EnableConfirmDialogProps } from './EnableConfirmDialog.types';

const c = t.googleSync.confirm;

export function EnableConfirmDialog(p: EnableConfirmDialogProps) {
  return (
    <Dialog
      title={c.enableTitle}
      glyph={{ tone: 'act', shape: 'hollow' }}
      description={c.enableBody}
      onClose={p.onCancel}
      compact
      actions={
        <>
          <Button variant="secondary" data-autofocus onClick={p.onCancel}>
            {c.cancel}
          </Button>
          <Button disabled={p.pending} onClick={p.onConfirm}>
            {c.enableOk}
          </Button>
        </>
      }
    >
      {p.failed && <FormAlert>{t.googleSync.common.saveError}</FormAlert>}
    </Dialog>
  );
}
