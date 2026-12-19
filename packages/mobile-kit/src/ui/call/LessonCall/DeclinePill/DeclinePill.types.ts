import type { CallPalette } from '@ab/catalog';

export interface DeclinePillProps {
  c: CallPalette;
  word: string;
  /** The spoken name: says what is declined. */
  label: string;
  onDecline: () => void;
}
