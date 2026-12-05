import type { ReactNode } from 'react';

export interface SheetFrameProps {
  title: string;
  onCancel: () => void;
  children: ReactNode;
}
