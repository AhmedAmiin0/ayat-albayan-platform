import type { CoverRow } from '@ab/shared';

export interface MoveDrawerProps {
  row: CoverRow;
  /** The leave this lesson is decided in. */
  timeOffId: string;
  onClose: () => void;
  /** The lesson was moved or its request answered; the words to say so. */
  onDone: (message: string) => void;
  onRefused: (row: CoverRow, error: unknown) => void;
  /** Moved, and nobody heard of it. */
  onUntold: (row: CoverRow) => void;
}
