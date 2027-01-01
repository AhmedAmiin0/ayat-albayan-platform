import type { ReactNode } from 'react';

export interface PeriodGateProps {
  read: { data: unknown; isError: boolean; isPlaceholderData?: boolean; refetch: () => unknown };
  children: ReactNode;
  /** Wait for this period's own answer instead of showing the last period's kept data. */
  fresh?: boolean;
}
