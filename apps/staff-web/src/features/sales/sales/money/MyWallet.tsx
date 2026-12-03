import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, EmptyState, FormAlert, ListSkeleton, Pager, t } from '@ab/web-kit';
import { useBellSignal } from '@/features/messaging/notifications';
import {
  MY_COMMISSIONS_PAGE_SIZE,
  MY_MONEY_KEY,
  myCommissionsQuery,
  myEarningsQuery,
} from '@/features/sales/sales/api';
import { CommissionEntry } from './CommissionEntry';
import { CommissionMonth } from './CommissionMonth';
import { WalletCard } from './WalletCard';

const W = t.assistantPortal.wallet;

/** A read that failed: the sales pages' words and a retry. */
function Failed({ retry }: { retry: () => unknown }) {
  return (
    <FormAlert>
      {t.sales.loadFailed}{' '}
      <Button type="button" variant="secondary" size="sm" onClick={() => void retry()}>
        {t.sales.retry}
      </Button>
    </FormAlert>
  );
}

/** Balance per currency; a new-commission bell signal refreshes both without extra requests. */
export function MyWallet() {
  const [shown, setShown] = useState({ page: 1, month: '' });
  const earnings = useQuery(myEarningsQuery);
  const list = useQuery(myCommissionsQuery(shown));
  useBellSignal('commission_earned', MY_MONEY_KEY);
  const rows = list.data?.items ?? [];
  return (
    <div className="grid gap-4">
      {earnings.data ? (
        <WalletCard wallet={earnings.data.wallet ?? {}} />
      ) : earnings.isError ? (
        <Failed retry={earnings.refetch} />
      ) : (
        <ListSkeleton rows={1} />
      )}
      <section aria-labelledby="wallet-list-title" className="grid gap-1">
        <h2 id="wallet-list-title" className="font-display text-h3 font-bold">
          {W.list}
        </h2>
        <CommissionMonth
          value={shown.month}
          latest={earnings.data?.current_month}
          onChange={(month) => setShown({ page: 1, month })}
        />
        {rows.length > 0 ? (
          <ul aria-labelledby="wallet-list-title">
            {rows.map((c) => (
              <CommissionEntry key={c.id} entry={c} />
            ))}
          </ul>
        ) : list.data ? (
          <EmptyState title={W.empty}>{W.emptyHint}</EmptyState>
        ) : list.isError ? (
          <Failed retry={list.refetch} />
        ) : (
          <ListSkeleton />
        )}
        <Pager
          page={shown.page}
          total={list.data?.total ?? 0}
          pageSize={MY_COMMISSIONS_PAGE_SIZE}
          onPage={(page) => setShown({ ...shown, page })}
        />
      </section>
    </div>
  );
}
