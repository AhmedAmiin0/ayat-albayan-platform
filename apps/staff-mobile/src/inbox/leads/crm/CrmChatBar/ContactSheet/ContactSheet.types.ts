import type { ThreadLesson } from '@ab/shared';

export interface ContactSheetProps {
  open: boolean;
  thread: string;
  /** The conversation; its notes are read only while the sheet is open. */
  id: string;
  lessons: readonly ThreadLesson[] | undefined;
  onClose: () => void;
}

export interface ContactLine {
  key: string;
  text: string;
}
