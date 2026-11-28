import type { ReactNode } from 'react';

export interface RescheduleFrameProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}
