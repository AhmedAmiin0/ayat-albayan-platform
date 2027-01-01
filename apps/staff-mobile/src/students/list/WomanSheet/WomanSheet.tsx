import { CourseMoveSheet } from '@/students/course-actions/CourseMoveSheet';
import type { WomanSheetProps } from './WomanSheet.types';

/** Beside the list, not in her row: the row leaves the list once a woman is chosen. */
export function WomanSheet({ choice: { girl, close, openFile } }: WomanSheetProps) {
  if (girl === null) return null;
  const { id, name, code } = girl;
  return (
    <CourseMoveSheet
      sub={{ studentId: id }}
      kind="teacher"
      listed={{ name, code, openFile }}
      onClose={close}
      onDone={close}
    />
  );
}
