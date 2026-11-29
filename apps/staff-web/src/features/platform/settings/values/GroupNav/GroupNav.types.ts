import type { ValuesGroupId } from '@/features/platform/settings/values/lib/value-groups-view';

export type GroupNavValue = ValuesGroupId | 'all';

export interface GroupTabsInput {
  counts: Partial<Record<ValuesGroupId, number>>;
  /** Only present while searching or filtering. */
  allCount?: number | undefined;
}

export interface GroupNavProps extends GroupTabsInput {
  /** Null while the all-results view (a search or filter) is shown. */
  current: ValuesGroupId | null;
  onPick: (id: ValuesGroupId) => void;
}
