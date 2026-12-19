import type { ReactNode } from 'react';

export interface SwatchProps {
  /** The spoken name: the colour's or the eraser's word. */
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  /** The dot or icon inside the 44 pt target. */
  children: ReactNode;
}
