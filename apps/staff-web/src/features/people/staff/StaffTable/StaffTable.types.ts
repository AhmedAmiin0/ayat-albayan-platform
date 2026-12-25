import type { ReactNode } from 'react';

export interface TableHead {
  label: string;
  /** Read but not drawn, over a column of buttons. */
  hidden?: boolean;
}

export interface StaffTableProps {
  /** The table's name; it is not drawn. */
  caption: string;
  heads: readonly TableHead[];
  children: ReactNode;
}
