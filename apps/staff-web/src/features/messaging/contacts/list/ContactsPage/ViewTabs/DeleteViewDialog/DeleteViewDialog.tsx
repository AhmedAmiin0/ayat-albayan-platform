import { t } from '@ab/web-kit';
import { ActionDialog } from '@/features/messaging/contacts/ActionDialog';
import type { DeleteViewDialogProps } from './DeleteViewDialog.types';

/** Deletes one's own saved view; the contacts it showed are untouched. */
export function DeleteViewDialog({ text, busy, error, onDelete, onClose }: DeleteViewDialogProps) {
  return (
    <ActionDialog
      danger
      title={t.crm.contacts.web.list.deleteView}
      confirmLabel={t.common.delete}
      onConfirm={onDelete}
      onClose={onClose}
      disabled={busy}
      error={error}
    >
      <p className="text-sm">{text}</p>
    </ActionDialog>
  );
}
