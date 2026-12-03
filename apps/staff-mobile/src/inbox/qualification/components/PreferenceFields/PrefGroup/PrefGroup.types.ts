import type { ReactNode } from 'react';

export interface PrefGroupProps {
  label: string;
  error: string | undefined;
  children: ReactNode;
}
