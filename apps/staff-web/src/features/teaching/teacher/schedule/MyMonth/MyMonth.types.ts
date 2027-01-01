import type { ReactNode } from 'react';

export interface MyMonthProps {
  /** The period switch, in the page head. */
  toggle?: ReactNode;
  /** The calendar's date, kept across day, week and month; none = today. */
  date?: string;
  onDate?: (date: string) => void;
  /** A day of the month opens her day. */
  onDay?: (date: string) => void;
}
