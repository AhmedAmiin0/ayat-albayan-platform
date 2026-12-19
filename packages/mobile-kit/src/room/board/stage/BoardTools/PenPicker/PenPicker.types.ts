import type { PenColor } from '@ab/shared/board';

export interface PenChoice {
  pen: PenColor;
  /** The colour in this viewer's theme. */
  ink: string;
  label: string;
  selected: boolean;
}

export interface PenPickerProps {
  pens: readonly PenChoice[];
  eraser: boolean;
  pick: (pen: PenColor) => void;
  erase: () => void;
}
