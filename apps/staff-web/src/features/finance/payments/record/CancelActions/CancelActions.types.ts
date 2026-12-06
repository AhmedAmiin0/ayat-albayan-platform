import type { ReactNode } from 'react';

export interface CancelActionsProps {
  onClose: () => void;
  /** The dialog's submit button. */
  children: ReactNode;
}
