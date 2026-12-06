import type { ReactNode } from 'react';

export interface CancelActionsProps {
  canPropose: boolean;
  onPropose: () => void;
  onClose: () => void;
  /** The cancel's submit button. */
  children: ReactNode;
}
