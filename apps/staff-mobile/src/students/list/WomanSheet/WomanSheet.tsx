import { CourseMoveSheet } from '@/students/course-actions/CourseMoveSheet';
import type { WomanSheetProps } from './WomanSheet.types';

/** Beside the list, not in her row: the row leaves the list once a woman is chosen. */
export function WomanSheet({ choice: { girl, close, openFile } }: WomanSheetProps) {
  if (girl === null) return null;
  return (
    <CourseMoveSheet
      sub={{ studentId: girl.id }}
      kind="teacher"
      listed={{ name: girl.name, code: girl.code, openFile }}
      onClose={close}
      onDone={close}
    />
  );
}
