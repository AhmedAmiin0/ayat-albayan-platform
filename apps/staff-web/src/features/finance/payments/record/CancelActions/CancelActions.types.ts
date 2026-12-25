import type { ReactNode } from 'react';

export interface CancelActionsProps {
  onClose: () => void;
  /** A save is under way: the dialog cannot be left. */
  busy?: boolean;
  /** The dialog's submit button. */
  children: ReactNode;
}
