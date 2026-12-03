import type { TrialHistory } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';

export interface HistoryToggleProps {
  query: UseQueryResult<TrialHistory>;
}
