import type { ReactNode } from 'react';

export interface MyWeekProps {
  /** The period switch, in the page head. */
  toggle?: ReactNode;
  /** A day head opens her day. */
  onDay?: (date: string) => void;
}
