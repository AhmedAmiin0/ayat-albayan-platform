import { Button, Dialog, t } from '@ab/web-kit';
import type { ResumeLeadDialogProps } from './ResumeLeadDialog.types';

/** A lead who opted out of marketing by message must be confirmed before resuming. */
export function ResumeLeadDialog({ busy, onCancel, onConfirm }: ResumeLeadDialogProps) {
  return (
    <Dialog
      title={t.followUps.resumeLeadTitle}
      glyph={{ tone: 'act', shape: 'hollow' }}
      onClose={onCancel}
      compact
      actions={
        <>
          <Button variant="secondary" onClick={onCancel}>
            {t.common.cancel}
          </Button>
          <Button variant="danger-quiet" disabled={busy} onClick={onConfirm}>
            {t.followUps.resumeLeadYes}
          </Button>
        </>
      }
    >
      <p className="text-sm text-ink-2">{t.followUps.resumeLeadConfirm}</p>
    </Dialog>
  );
}
