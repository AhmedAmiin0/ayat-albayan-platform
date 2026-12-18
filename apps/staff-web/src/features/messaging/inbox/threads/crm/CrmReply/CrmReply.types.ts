import type { ReactNode } from 'react';

export interface CrmReplyProps {
  phone: string;
  /** Today's reply box, untouched. */
  reply: ReactNode;
}
