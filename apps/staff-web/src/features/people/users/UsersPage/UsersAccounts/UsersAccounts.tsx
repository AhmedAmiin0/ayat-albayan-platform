import { Button, FormAlert, Pager, t } from '@ab/web-kit';
import { DataTable } from '@/components/data-table/DataTable';
import { UsersSearch } from '@/features/people/users/UsersSearch';
import type { UsersAccountsProps } from './UsersAccounts.types';
import { usersAccountsView } from './users-accounts.helpers';

/** The accounts list: the page's one fill table, its filters and pager. */
export function UsersAccounts(props: UsersAccountsProps) {
  const v = usersAccountsView(props);
  const { view, list } = v;
  return (
    <>
      {v.failed && (
        <FormAlert className="mb-3">
          {t.common.loadFailed}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={v.retry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
      <DataTable
        fill
        stacked
        columns={v.columns}
        data={list.data?.items ?? []}
        getRowId={(r) => r.id}
        onRowClick={v.open}
        emptyText={v.emptyText}
        label={t.users.title}
        toolbar={{
          search: <UsersSearch initial={view.q} onSearch={v.search} />,
          extra: v.filters,
          total: list.data?.total,
        }}
      />
      {list.data && (
        <Pager
          page={view.page}
          total={list.data.total}
          pageSize={list.data.pageSize}
          onPage={v.toPage}
        />
      )}
    </>
  );
}
