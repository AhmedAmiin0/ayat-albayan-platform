import type { CoverRow } from '@ab/shared';

export interface MoveDrawerProps {
  row: CoverRow;
  onClose: () => void;
  /** The lesson was moved or its request answered; the words to say so. */
  onDone: (message: string) => void;
}
