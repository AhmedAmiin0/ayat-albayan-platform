import { Button, t } from '@ab/web-kit';
import type { DialogActionsProps } from './DialogActions.types';

export function DialogActions({ count, busy, onSend, isDone, onClose }: DialogActionsProps) {
  if (isDone) return <Button onClick={onClose}>{t.common.close}</Button>;
  return (
    <>
      <Button variant="ghost" disabled={busy} onClick={onClose}>
        {t.common.cancel}
      </Button>
      <Button disabled={count === 0 || busy} aria-busy={busy || undefined} onClick={onSend}>
        {t.hr.existing.submit.replace('{n}', String(count))}
      </Button>
    </>
  );
}
