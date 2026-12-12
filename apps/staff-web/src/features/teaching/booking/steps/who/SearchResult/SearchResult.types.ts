import type { StudentListItemView } from '@ab/shared';

export interface SearchResultProps {
  row: StudentListItemView;
  /** Reopens the wizard for this student. */
  onOpen: () => void;
  /** Adds them to this group lesson; absent when they cannot join it. */
  onAdd?: (() => void) | undefined;
}
