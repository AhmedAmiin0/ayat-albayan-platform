import type { MessageView } from '@ab/shared';
import type { ReactNode } from 'react';

export interface SelectableRowProps {
  message: MessageView;
  children: ReactNode;
}
