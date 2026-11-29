import type { ValuesGroupId } from '@/features/platform/settings/values/lib/value-groups-view';

/** Where the view stands: one group, or every search/filter result. */
export interface ViewSpot {
  group: ValuesGroupId;
  all: boolean;
}
