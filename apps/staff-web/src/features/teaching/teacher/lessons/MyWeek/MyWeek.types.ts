import type { ReactNode } from 'react';

export interface MyWeekProps {
  /** The period switch, in the page head. */
  toggle?: ReactNode;
  /** The calendar's date, kept across day, week and month; none = today. */
  date?: string;
  onDate?: (date: string) => void;
  /** A day head opens her day. */
  onDay?: (date: string) => void;
}
