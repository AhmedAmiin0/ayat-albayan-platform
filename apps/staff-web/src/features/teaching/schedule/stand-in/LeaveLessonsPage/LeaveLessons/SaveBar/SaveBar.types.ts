import type { RowState } from '@/features/teaching/schedule/stand-in/decisions';

export interface SaveBarProps {
  /** The rows with something to save. */
  ready: readonly RowState[];
  busy: boolean;
  onSave: () => void;
}
