import { RadioChips, t } from '@ab/web-kit';
import { ActionDialog } from '@/features/messaging/contacts/ActionDialog';
import type { MergeDialogProps } from './MergeDialog.types';
import { useMergeDialog } from './use-merge-dialog';

/** The person picks the contact that stays; the server refuses two families or two teachers. */
export function MergeDialog(props: MergeDialogProps) {
  const v = useMergeDialog(props);
  return (
    <ActionDialog
      title={t.crm.contacts.web.bulk.mergeTitle}
      description={t.crm.contacts.web.bulk.mergeHint}
      confirmLabel={t.crm.contacts.web.bulk.mergeConfirm}
      onConfirm={v.merge}
      onClose={props.onClose}
      disabled={props.busy}
      error={props.error}
    >
      <RadioChips
        name="merge-kept"
        legend={t.crm.contacts.web.bulk.mergeKeep}
        options={v.options}
        value={v.kept}
        onChange={v.setKept}
      />
    </ActionDialog>
  );
}
