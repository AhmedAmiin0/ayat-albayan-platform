import type { RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type { SaveSummary } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';

export interface SaveBarProps {
  /** The rows with something to save, of `total` that still wait for a decision. */
  ready: readonly RowState[];
  total: number;
  summary: Pick<SaveSummary, 'refused' | 'unsure'>;
  busy: boolean;
  onSave: () => void;
}
