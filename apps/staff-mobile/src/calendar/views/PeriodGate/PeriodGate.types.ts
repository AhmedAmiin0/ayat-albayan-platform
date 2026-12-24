import type { ReactNode } from 'react';

export interface PeriodGateProps {
  read: { data: unknown; isError: boolean; isPlaceholderData?: boolean; refetch: () => unknown };
  children: ReactNode;
}
