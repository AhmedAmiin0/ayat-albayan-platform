import type { ReactNode } from 'react';

export interface ActionDialogProps {
  title: string;
  description?: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  disabled: boolean;
  /** Why the last confirm failed, in the kit's alert; a new attempt clears it. */
  error?: string | null;
  /** A destructive confirm (a short card), else a sheet with fields. */
  danger?: boolean;
  children: ReactNode;
}
