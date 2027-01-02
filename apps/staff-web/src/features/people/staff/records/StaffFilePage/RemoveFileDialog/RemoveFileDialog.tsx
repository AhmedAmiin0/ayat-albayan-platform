import { t } from '@ab/web-kit';
import { ConfirmDialog } from '@/features/people/staff/records/ConfirmDialog';
import type { RemoveFileDialogProps } from './RemoveFileDialog.types';
import { useRemoveFileDialog } from './use-remove-file-dialog';

/** Deletes a file made by mistake; one that holds anything is refused by the server. */
export function RemoveFileDialog(props: RemoveFileDialogProps) {
  const { remove, title, onYes } = useRemoveFileDialog(props);
  return (
    <ConfirmDialog
      title={title}
      text={t.hr.file.remove.text}
      yes={t.hr.file.remove.open}
      danger
      onYes={onYes}
      onClose={props.onClose}
      write={remove}
    />
  );
}
