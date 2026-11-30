import { Button, Dialog, t } from '@ab/web-kit';
import type { ClearSecretDialogProps } from './ClearSecretDialog.types';

export function ClearSecretDialog({ label, pending, onCancel, onConfirm }: ClearSecretDialogProps) {
  const s = t.integrations;
  return (
    <Dialog
      compact
      title={s.clearSecret}
      onClose={onCancel}
      actions={
        <>
          <Button variant="ghost" data-autofocus onClick={onCancel}>
            {t.common.cancel}
          </Button>
          <Button variant="danger" disabled={pending} onClick={onConfirm}>
            {s.clearSecret}
          </Button>
        </>
      }
    >
      <p>{s.clearConfirm.replace('{key}', label)}</p>
    </Dialog>
  );
}
