import type { ReactNode } from 'react';

export interface ChatFinderProps {
  /** Hides the search and the new chat: a preview is read only. */
  off: boolean;
  /** What the screen shows while the box is empty. */
  children: ReactNode;
}
