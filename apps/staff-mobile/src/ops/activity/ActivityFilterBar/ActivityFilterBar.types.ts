import type { ActivityFilters } from '@/ops/activity/activity-filters';

export interface ActivityFilterBarProps {
  value: ActivityFilters;
  onChange: (next: ActivityFilters) => void;
}
