import type { ReactNode } from 'react';

export interface MyMonthProps {
  /** The period switch, in the page head. */
  toggle?: ReactNode;
  /** A day of the month opens her day. */
  onDay?: (date: string) => void;
}
