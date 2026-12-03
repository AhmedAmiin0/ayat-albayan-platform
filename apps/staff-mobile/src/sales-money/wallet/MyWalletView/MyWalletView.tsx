import { LazyList, t } from '@ab/mobile-kit';
import { LoadState } from '@/sales-money/components/LoadState';
import { CommissionEntry } from '@/sales-money/wallet/CommissionEntry';
import { useMyWalletView } from './use-my-wallet-view';
import { WalletHeader } from './WalletHeader';

export function MyWalletView() {
  const { earnings, list, month, setMonth, pull } = useMyWalletView();
  return (
    <LazyList
      testID="wallet-list"
      accessibilityLabel={t.assistantPortal.wallet.list}
      paged={list}
      onRefresh={pull}
      keyExtractor={(c) => c.id}
      renderItem={({ item }) => <CommissionEntry entry={item} />}
      ListHeaderComponent={
        <WalletHeader
          earnings={earnings}
          listLoaded={list.data !== undefined}
          month={month}
          onMonth={setMonth}
        />
      }
      ListEmptyComponent={
        <LoadState
          status={{ data: list.data, isError: list.isError, refetch: pull }}
          empty
          emptyTitle={t.assistantPortal.wallet.empty}
          emptyHint={t.assistantPortal.wallet.emptyHint}
        />
      }
    />
  );
}
