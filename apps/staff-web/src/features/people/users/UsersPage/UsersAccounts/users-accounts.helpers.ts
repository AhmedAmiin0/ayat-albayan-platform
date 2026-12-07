import { queryStateOf, t, type QueryStateKind } from '@ab/web-kit';
import { usersColumns } from '@/features/people/users/usersColumns';
import { usersFilters } from '@/features/people/users/use-users-filters';
import type { UsersAccountsProps } from './UsersAccounts.types';

/** The table's empty line says loading only while loading, never beside a failure. */
const EMPTY_TEXT: Readonly<Record<QueryStateKind, () => string>> = {
  loading: () => t.common.loading,
  error: () => '',
  empty: () => t.users.empty,
  data: () => t.users.empty,
};

/** What the accounts view shows, worked out from its props. */
export function usersAccountsView({ view, onView, list, onOpen }: UsersAccountsProps) {
  return {
    view,
    list,
    open: (row: { id: string }) => onOpen(row.id),
    columns: usersColumns(onOpen),
    failed: queryStateOf(list) === 'error',
    emptyText: EMPTY_TEXT[queryStateOf(list)](),
    search: (q: string) => onView({ ...view, q, page: 1 }),
    filters: usersFilters(view, onView),
    toPage: (page: number) => onView({ ...view, page }),
    retry: () => void list.refetch(),
  };
}
