import type { ReactNode } from 'react';

export interface ConfirmSwitchProps {
  title: string;
  /** What the change does, in plain words (who is reached, what stops). */
  description: string;
  yes: string;
  onYes: () => void;
  onClose: () => void;
  pending: boolean;
  failed: boolean;
  children?: ReactNode;
}
