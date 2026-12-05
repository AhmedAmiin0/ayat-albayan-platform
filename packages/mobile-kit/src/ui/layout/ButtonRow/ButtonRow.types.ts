import type { ReactElement, ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';

export interface ButtonRowProps {
  /** 2–3 Buttons (null children are dropped); a lone one fills the row. */
  children: ReactNode;
  testID?: string;
}

export interface ButtonRowView {
  items: ReactElement[];
  /** Every label fits its equal cell on one line: a row; else a full-width stack. */
  fits: boolean;
  onLayout: (e: LayoutChangeEvent) => void;
}
