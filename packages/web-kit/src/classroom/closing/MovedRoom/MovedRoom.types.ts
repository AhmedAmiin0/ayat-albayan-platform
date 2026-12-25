import type { ReactNode } from 'react';

export interface MovedRoomProps {
  /** The page's own new join; none: the closing screen offers what the page has. */
  follow: (() => void) | undefined;
  /** That join was refused: only the closing screen can say why. */
  refused: boolean;
  /** The ordinary closing screen. */
  children: ReactNode;
}
