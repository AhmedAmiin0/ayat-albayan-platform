import type { RouteResult } from '@ab/core';
import type { studentRoutes } from '@ab/shared';

export interface StudentResultsProps {
  results: { isFetching: boolean; data: RouteResult<typeof studentRoutes.list> | undefined };
  onSearch: (term: string) => void;
  onOpenStudent: (id: string) => void;
}
