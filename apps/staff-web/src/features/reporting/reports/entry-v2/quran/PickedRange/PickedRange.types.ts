import type { SurahRange } from '@ab/shared';

export interface PickedRangeProps {
  range: SurahRange;
  /** The ayah after the last report's range, or null when there is none. */
  after: number | null;
  onNarrow: (change: { from?: number; to?: number }) => void;
}
