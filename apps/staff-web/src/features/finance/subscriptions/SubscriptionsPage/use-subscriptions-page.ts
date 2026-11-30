import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/features/people/auth';
import { toFilterSearch, toSortSearch, type SortDir } from '@/lib/list/list-search';
import { subscriptionsQuery } from '@/features/finance/subscriptions/api';
import { subscriptionsTable } from '@/features/finance/subscriptions/search';
import { subscriptionColumns } from '@/features/finance/subscriptions/subscription-columns';
import { useSubscriptionFilters } from '@/features/finance/subscriptions/use-subscription-filters';
import { filterValuesOf, isBare, pageSearch } from './page-view';
import type { SubscriptionsPageProps } from './SubscriptionsPage.types';
import { usePageDialogs } from './use-page-dialogs';

export function useSubscriptionsPage({ search, onSearch, onOpenStudent }: SubscriptionsPageProps) {
  const { can } = usePermissions();
  const { status, page = 1 } = search;
  const table = subscriptionsTable(search);
  const list = useQuery(subscriptionsQuery({ status, page, ...table }));
  const reset = (patch: Record<string, unknown>) => onSearch({ ...patch, page: undefined });
  const extra = useSubscriptionFilters({ status, onChange: reset });
  const dialogs = usePageDialogs();
  const columns = subscriptionColumns({
    onPay: (sub, kind) => dialogs.setPaying({ sub, kind }),
    onPause: (s) =>
      dialogs.setCourse({ studentId: s.student.id, resume: false, subscriptionId: s.id }),
    onResume: (s) =>
      dialogs.setCourse({ studentId: s.student.id, resume: true, subscriptionId: s.id }),
    canPause: can('courses.pause'),
    onCancel: dialogs.setCancelling,
    onOpen: onOpenStudent,
  });
  return {
    list,
    table,
    columns,
    extra,
    dialogs,
    filterValues: filterValuesOf(search),
    bare: isBare(list.data?.total, search, table.filters),
    onSort: (next: { key?: string; dir?: SortDir }) => reset(toSortSearch(next)),
    onFilter: (key: string, v: string) => reset(toFilterSearch(key, v)),
    onPage: (p: number) => onSearch(pageSearch(p)),
  };
}
