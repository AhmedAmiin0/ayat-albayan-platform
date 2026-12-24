import { t } from '@ab/web-kit';
import { ActionDialog } from '@/features/messaging/contacts';
import { spoken } from '@/features/sales/pipeline/StagesPage/stages-page.helpers';
import type { ArchiveDialogProps } from './ArchiveDialog.types';

/** Archive one pipeline or stage after a confirm; a refusal stays inside it, in words. */
export function ArchiveDialog({ target, busy, error, onConfirm, onClose }: ArchiveDialogProps) {
  return (
    <ActionDialog
      danger
      title={spoken(t.crm.pipeline.stagesPage.archiveConfirm, target.name)}
      confirmLabel={t.crm.pipeline.stagesPage.archive}
      disabled={busy}
      error={error}
      onConfirm={() => onConfirm(target)}
      onClose={onClose}
    >
      {null}
    </ActionDialog>
  );
}
