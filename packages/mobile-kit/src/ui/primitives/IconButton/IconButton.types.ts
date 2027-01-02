import type { ReactNode } from 'react';

export type IconButtonVariant = 'ghost' | 'filled' | 'inverse';

export interface IconButtonProps {
  /** The spoken name: the icon itself is hidden from screen readers. */
  label: string;
  onPress: () => void;
  /**
   * ghost: lapis wash when pressed (a header action). filled: the lapis circle (send). inverse:
   * ghost on a Notice, whose ink the wash would hide.
   */
  variant?: IconButtonVariant;
  disabled?: boolean;
  /** A toggle: announced as selected or not (pair it with `filled` for its on look). */
  selected?: boolean;
  /** Narrower (34pt) inside a crowded bar such as the chat pill; hitSlop keeps the 44pt target. */
  compact?: boolean;
  /** Its height (and width unless compact); 44pt by default, 48 for the channel's send circle. */
  size?: number;
  testID?: string;
  children: ReactNode;
}
