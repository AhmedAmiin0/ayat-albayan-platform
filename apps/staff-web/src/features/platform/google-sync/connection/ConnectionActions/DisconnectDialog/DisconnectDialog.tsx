import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import type { DisconnectDialogProps } from './DisconnectDialog.types';

const s = t.googleSync.connection;

export function DisconnectDialog(p: DisconnectDialogProps) {
  return (
    <Dialog
      title={s.disconnect}
      glyph={{ tone: 'bad', shape: 'struck' }}
      description={s.disconnectConfirm}
      onClose={p.onCancel}
      compact
      actions={
        <>
          <Button variant="secondary" data-autofocus onClick={p.onCancel}>
            {t.googleSync.confirm.cancel}
          </Button>
          <Button variant="danger" disabled={p.pending} onClick={p.onConfirm}>
            {s.disconnect}
          </Button>
        </>
      }
    >
      {p.failed && <FormAlert>{t.googleSync.common.saveError}</FormAlert>}
    </Dialog>
  );
}
