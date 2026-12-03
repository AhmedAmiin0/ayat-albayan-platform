import type { ReactNode } from 'react';

export interface CardProps {
  title?: string;
  aside?: string | null;
  optional?: boolean;
  tone?: 'raised' | 'wash';
  children: ReactNode;
}
