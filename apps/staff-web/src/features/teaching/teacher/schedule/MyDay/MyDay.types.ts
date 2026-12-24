import type { ReactNode } from 'react';

export interface MyDayProps {
  /** The period switch, in the page head. */
  toggle?: ReactNode;
  /** The day shown, in her zone. */
  date: string;
  onDate: (date: string) => void;
}
