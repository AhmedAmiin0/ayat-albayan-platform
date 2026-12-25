import { t } from '@ab/web-kit';
import { ConfirmDialog } from '@/features/people/staff/records/ConfirmDialog';
import type { DeletePaperProps } from './DeletePaper.types';
import { useDeletePaper } from './use-delete-paper';

/** Says plainly what a delete leaves: nothing, or the copy on Google Drive (docs/81 §6). */
export function DeletePaper(props: DeletePaperProps) {
  const { title, text, onYes, remove } = useDeletePaper(props);
  return (
    <ConfirmDialog
      title={title}
      text={text}
      yes={t.hr.file.papers.delete.yes}
      danger
      onYes={onYes}
      onClose={props.onClose}
      write={remove}
    />
  );
}
