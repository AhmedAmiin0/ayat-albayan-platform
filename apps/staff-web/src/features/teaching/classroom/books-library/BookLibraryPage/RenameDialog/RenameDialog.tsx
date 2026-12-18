import { Dialog, Field, FormAlert, Input, t } from '@ab/web-kit';
import { SaveActions } from '@/features/teaching/classroom/books-library/BookLibraryPage/SaveActions';
import type { RenameDialogProps } from './RenameDialog.types';
import { useRenameDialog } from './use-rename-dialog';

/** The book's title as teachers see it in the lesson's books sheet. */
export function RenameDialog(props: RenameDialogProps) {
  const v = useRenameDialog(props);
  return (
    <Dialog
      layout="sheet"
      title={t.bookLibrary.renameDialog.title}
      onClose={props.onClose}
      actions={<SaveActions onCancel={props.onClose} onSave={v.submit} busy={v.busy} />}
    >
      <div className="grid gap-3">
        <Field label={t.bookLibrary.renameDialog.label} required error={v.error}>
          {(field) => (
            <Input
              {...field}
              value={v.title}
              maxLength={v.titleMax}
              onChange={(e) => v.setTitle(e.target.value)}
            />
          )}
        </Field>
        {v.saveFailed && <FormAlert>{t.bookLibrary.saveFailed}</FormAlert>}
      </div>
    </Dialog>
  );
}
