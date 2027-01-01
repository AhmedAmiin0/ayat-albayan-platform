import { ChangeTeacherDialog } from '@/features/teaching/course-actions';
import type { GirlsDialogProps } from './GirlsDialog.types';

/** Beside the table, not in her row: the row leaves the list once a woman is chosen. */
export function GirlsDialog({ girl, close, done, openFile }: GirlsDialogProps) {
  if (girl === null) return null;
  return (
    <ChangeTeacherDialog
      studentId={girl.id}
      mode="admin"
      listed={{ name: girl.name, code: girl.code, openFile }}
      onClose={close}
      onDone={done}
    />
  );
}
