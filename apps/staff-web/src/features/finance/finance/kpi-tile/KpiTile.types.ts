import type { ReactNode } from 'react';
import type { QueryRead as QueryStateQuery } from '@ab/client-core';

export interface KpiTileProps<T> {
  label: string;
  to: '/admin/payouts' | '/admin/receivables';
  query: QueryStateQuery<T>;
  children: (data: T) => ReactNode;
}
