import type { ReactNode } from 'react';

export interface CrmChatGateProps {
  phone: string;
  /** Today's chat pane. */
  children: ReactNode;
}
