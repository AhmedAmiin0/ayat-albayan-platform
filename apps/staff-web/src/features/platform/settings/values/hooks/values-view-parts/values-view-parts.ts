import type { CustomConfigView, SettingKey } from '@ab/settings';
import { t } from '@ab/web-kit';
import {
  allRows,
  groupRows,
  type RowQuery,
} from '@/features/platform/settings/values/lib/value-rows';
import {
  GROUP_IDS,
  groupLabel,
  groupOfKey,
  isOwnedGroup,
  OWNER_PAGE,
  type ValuesGroupId,
} from '@/features/platform/settings/values/lib/value-groups-view';
import type { ViewSpot } from './values-view-parts.types';

const showsCustom = ({ group, all }: ViewSpot): boolean => group === 'custom' && !all;

export const customState = (spot: ViewSpot, custom: { isError: boolean; isPending: boolean }) => ({
  customFailed: showsCustom(spot) && custom.isError,
  customLoading: showsCustom(spot) && custom.isPending,
});

export const captionOf = ({ group, all }: ViewSpot): string =>
  all ? t.settingsValues.all : groupLabel(group);

export const ownerNoteOf = ({ group, all }: ViewSpot): string | undefined =>
  !all && isOwnedGroup(group) ? OWNER_PAGE[group].label : undefined;

export const rowsOf = (spot: ViewSpot, entries: readonly CustomConfigView[], query: RowQuery) =>
  spot.all ? allRows(entries, query) : groupRows(spot.group, entries);

export const groupCounts = (entries: readonly CustomConfigView[]): Record<string, number> =>
  Object.fromEntries(GROUP_IDS.map((id) => [id, groupRows(id, entries).length]));

export const filterCounts = (entries: readonly CustomConfigView[], query: RowQuery) => ({
  modified: allRows(entries, { ...query, q: '', filter: 'modified' }).length,
  public: allRows(entries, { ...query, q: '', filter: 'public' }).length,
});

/** The unsaved-count link opens the group of the first unsaved row. */
export const firstDirtyGroupOf = (
  dirty: readonly SettingKey[],
  group: ValuesGroupId,
): ValuesGroupId => {
  const first = dirty[0];
  return (first && groupOfKey(first)) ?? group;
};
