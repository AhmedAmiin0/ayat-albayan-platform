import type { ReactNode } from 'react';

export interface PeriodGateProps {
  read: { data: unknown; isError: boolean; refetch: () => unknown };
  children: ReactNode;
}
