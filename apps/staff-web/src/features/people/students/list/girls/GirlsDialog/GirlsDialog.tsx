import { ChangeTeacherDialog } from '@/features/teaching/course-actions';
import type { GirlsDialogProps } from './GirlsDialog.types';

/** Beside the table, not in her row: the row leaves the list once a woman is chosen. */
export function GirlsDialog({ studentId, close, done }: GirlsDialogProps) {
  if (studentId === null) return null;
  return <ChangeTeacherDialog studentId={studentId} mode="admin" onClose={close} onDone={done} />;
}
