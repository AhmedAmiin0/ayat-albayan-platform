import { Dialog, FormAlert, t } from '@ab/web-kit';
import { draftOf, emptyDraft } from '@/features/platform/custom-config/custom-form';
import { CustomEntryForm } from '@/features/platform/custom-config/CustomEntryForm';
import type { CustomDialogsProps } from '@/features/platform/custom-config/CustomDialogs/CustomDialogs.types';

export function CustomEditDialog({ custom }: CustomDialogsProps) {
  const c = t.config.custom;
  const { editing } = custom;
  if (!editing) return null;
  return (
    <Dialog
      title={editing.mode === 'add' ? c.add : c.edit}
      description={c.hint}
      onClose={custom.closeEdit}
    >
      <CustomEntryForm
        initial={editing.mode === 'edit' ? draftOf(editing.entry) : emptyDraft()}
        editing={editing.mode === 'edit'}
        saving={custom.save.isPending}
        onSave={custom.submit}
        onCancel={custom.closeEdit}
      />
      {custom.save.isError && <FormAlert className="mt-3">{t.common.error}</FormAlert>}
    </Dialog>
  );
}
