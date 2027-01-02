import type { RowState } from '@/features/teaching/schedule/stand-in/decisions';
import type { SaveSummary } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';

export interface SaveBarProps {
  /** The rows decided by hand, of `total` that still wait for a decision. */
  ready: readonly RowState[];
  /** The rows with a proposal nobody looked at. */
  proposals: readonly RowState[];
  total: number;
  summary: Pick<SaveSummary, 'refused' | 'unsure'>;
  busy: boolean;
  onSave: () => void;
  onAcceptAll: () => void;
}
