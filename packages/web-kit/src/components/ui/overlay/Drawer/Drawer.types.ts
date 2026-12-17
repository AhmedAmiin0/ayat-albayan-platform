import type { ReactNode } from 'react';

export interface DrawerProps {
  /** Amiri title; also the panel's accessible name. */
  title: string;
  onClose: () => void;
  children: ReactNode;
}
