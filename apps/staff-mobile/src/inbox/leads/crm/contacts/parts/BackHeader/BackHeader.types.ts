import type { ReactNode } from 'react';

export interface BackHeaderProps {
  title: string;
  onBack: () => void;
  trailing?: ReactNode;
}
