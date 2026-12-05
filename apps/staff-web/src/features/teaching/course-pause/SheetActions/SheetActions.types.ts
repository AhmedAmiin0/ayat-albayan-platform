import type { ReactNode } from 'react';

export interface SheetActionsProps {
  onClose: () => void;
  /** The sheet's submit button. */
  children: ReactNode;
}
