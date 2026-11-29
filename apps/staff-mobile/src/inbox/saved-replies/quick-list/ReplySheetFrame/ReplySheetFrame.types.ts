import type { ReactNode } from 'react';

export interface ReplySheetFrameProps {
  onClose: () => void;
  children: ReactNode;
  tall?: boolean;
  name?: SheetName;
}

export interface SheetName {
  testID: string;
  close: string;
}

export interface SheetLook extends SheetName {
  /** Share of the window height the sheet takes. */
  ratio: number;
}
