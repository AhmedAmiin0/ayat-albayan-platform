import type { ReactNode } from 'react';

export interface FrameActionsProps {
  /** The buttons drawn after the submit one; with none, the submit button stands alone. */
  actions?: ReactNode;
  children: ReactNode;
}
