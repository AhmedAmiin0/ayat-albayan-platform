import { useQuery } from '@tanstack/react-query';
import { customConfigQuery } from '@/features/platform/custom-config';
import { googleStatusQuery } from '@/features/platform/google-sync';
import type { RowQuery } from '@/features/platform/settings/values/lib/value-rows';
import { resolveGroup } from '@/features/platform/settings/values/lib/value-groups-view';
import { useValues } from '@/features/platform/settings/values/values-context';
import { showsAll, type ValuesSearch } from '@/features/platform/settings/values/values-search';
import {
  captionOf,
  customState,
  filterCounts,
  firstDirtyGroupOf,
  groupCounts,
  ownerNoteOf,
  rowsOf,
} from './values-view-parts';

/** One group, or all search/filter results; Google status is read only when shown. */
export function useValuesView(search: ValuesSearch) {
  const api = useValues();
  const spot = { group: resolveGroup(search.group), all: showsAll(search) };
  const { group, all } = spot;
  const custom = useQuery(customConfigQuery);
  const entries = custom.data ?? [];
  const google = useQuery({ ...googleStatusQuery, enabled: all || group === 'google' }).data
    ?.settings;
  const query: RowQuery = {
    q: search.q ?? '',
    filter: search.filter,
    settings: api.settings,
    google,
  };
  const dirty = api.canWrite ? api.drafts.dirtyKeys() : [];
  return {
    group,
    all,
    google,
    rows: rowsOf(spot, entries, query),
    ...customState(spot, custom),
    retryCustom: () => void custom.refetch(),
    caption: captionOf(spot),
    note: ownerNoteOf(spot),
    counts: groupCounts(entries),
    filterCounts: filterCounts(entries, query),
    dirty,
    firstDirtyGroup: firstDirtyGroupOf(dirty, group),
  };
}
