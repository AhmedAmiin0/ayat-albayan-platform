import type { ActivityFilters } from '@/ops/activity/activity-filters';

export interface DateRangeProps {
  from: string;
  to: string;
  onChange: (patch: Partial<ActivityFilters>) => void;
}
