import type { ReactNode } from 'react';

export interface StudentBarProps {
  children: ReactNode;
  /** What becomes of the report once it is sent. */
  hint?: string | undefined;
}
