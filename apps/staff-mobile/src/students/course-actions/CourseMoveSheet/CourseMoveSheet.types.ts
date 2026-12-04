import type { CourseMoveKind, CourseRef } from '@ab/client-core';

export interface CourseMoveSheetProps {
  sub: CourseRef;
  kind: CourseMoveKind;
  onClose: () => void;
  /** Saved: the sheet closes and the file says so. */
  onDone: () => void;
}
