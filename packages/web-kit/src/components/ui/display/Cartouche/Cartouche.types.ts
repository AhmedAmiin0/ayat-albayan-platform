import type { ReactNode } from 'react';

export interface CartoucheProps {
  children: ReactNode;
  /** Heading level; the screen title is the h1. */
  as?: 'h1' | 'h2';
  className?: string;
}
