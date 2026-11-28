import type { ReactNode } from 'react';

export interface SquareButtonProps {
  /** The spoken name. */
  label: string;
  /** What it does, for a screen reader (a stepper's field name). */
  hint?: string;
  disabled?: boolean;
  /** Pressed fill: the sunk grey (default) or the lapis wash. */
  pressed?: 'sunk' | 'wash';
  onPress: () => void;
  children: ReactNode;
}
