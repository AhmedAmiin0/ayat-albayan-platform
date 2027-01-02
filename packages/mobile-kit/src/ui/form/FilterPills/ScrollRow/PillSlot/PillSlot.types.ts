import type { ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';

export interface PillSlotProps {
  value: string;
  onLayout: (value: string, e: LayoutChangeEvent) => void;
  children: ReactNode;
}
