import type { ReactNode } from 'react';

export interface SubPageHeadProps {
  title: string;
  subtitle?: string;
  /** The page's own action at the inline end. */
  action?: ReactNode;
}
