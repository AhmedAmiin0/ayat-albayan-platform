import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import { leadStatusStyle } from '@ab/money';
import { type ReactNode, useCallback, useState } from 'react';
import { View } from 'react-native';
import type { LeadView } from '@ab/shared';

import {
  EmptyState,
  ErrorState,
  type FilterPill,
  FilterPills,
  LazyList,
  ScreenHeader,
  t,
} from '@ab/mobile-kit';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { SearchField } from '@/core/ui/form/SearchField';
import { clockAt } from '@/inbox/shared/format';
import { activeFilterCount, leadListParams, NO_FILTERS, type LeadFilters } from '@/inbox/leads/list/lead-filters';
import { LeadsFilterBar } from '@/inbox/leads/list/LeadsFilterBar';
import { LeadRow } from '@/inbox/leads/list/LeadRow';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { queryPhase, type QueryPhase } from '@/core/lib/query-phase';

type Filter = 'all' | LeadStatus;

const keyOf = (lead: LeadView) => lead.id;

const filterPills = (): FilterPill<Filter>[] => [
  { value: 'all', label: t.leads.filterAll },
  ...LEAD_STATUSES.map((s) => ({ value: s, label: t.enums.leadStatus[s], ...leadStatusStyle[s] })),
];

/** Nothing while the first page loads; a failed first load offers a retry. */
const emptySlots = (o: { filtersOn: boolean; retry: () => void }) => {
  const empty = () => <EmptyState title={o.filtersOn ? t.mobileLeads.noMatch : t.leads.empty} />;
  return {
    loading: () => null,
    error: () => <ErrorState onRetry={o.retry} />,
    empty,
    ready: empty,
  } satisfies Record<QueryPhase, () => ReactNode>;
};

/** R-MOB-02, R-MOB-03: the API returns only the selected filter's total, so only it counts. */
export function LeadsList({ switcher }: { switcher: ReactNode }) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Filter>('all');
  const [filters, setFilters] = useState<LeadFilters>(NO_FILTERS);
  const list = usePagedList<LeadView>({ path: '/leads', params: leadListParams({ q, status, filters }) });
  // The row clock moves on every fetch but never before the list opened; read once to stay pure.
  const [opened] = useState(() => Date.now());
  const now = Math.max(opened, list.dataUpdatedAt);
  const renderRow = useCallback(({ item }: { item: LeadView }) => <LeadRow lead={item} now={now} />,
    [now]);
  const filtersOn = q !== '' || status !== 'all' || activeFilterCount(filters) > 0;
  const loaded = list.data !== undefined;
  const slots = emptySlots({ filtersOn, retry: list.refresh });
  const phase = queryPhase({ isError: list.isError, hasData: loaded, empty: true });
  const pills = filterPills().map((p) =>
    loaded && p.value === status ? { ...p, count: list.total } : p,
  );
  // Offline (no NetInfo): the refetch failed but the saved list is on screen; say how old it is.
  const stale = list.isError && loaded;
  const subtitle = stale ? t.mobile.lastUpdated.replace('{time}', clockAt(list.dataUpdatedAt, cycle, tz)) : undefined;

  return (
    <View style={{ flex: 1, gap: 8 }}>
      <ScreenHeader title={t.leads.title} size="h2" connecting count={loaded ? list.total : undefined} subtitle={subtitle} />
      {switcher}
      <SearchField compact onSearch={setQ} label={t.leads.searchPlaceholder} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <LeadsFilterBar filters={filters} onChange={setFilters}
          total={loaded ? list.total : undefined} />
        <View style={{ flex: 1 }}>
          <FilterPills items={pills} value={status} onChange={setStatus}
            accessibilityLabel={t.leads.status} />
        </View>
      </View>
      <LazyList
        paged={list}
        keyExtractor={keyOf}
        renderItem={renderRow}
        extraData={now}
        ListEmptyComponent={slots[phase]()}
      />
    </View>
  );
}
