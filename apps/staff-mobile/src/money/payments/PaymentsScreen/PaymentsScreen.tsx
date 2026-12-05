import type { PaymentKind } from '@ab/catalog';
import type { PaymentView } from '@ab/money';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  AppText,
  BackButton,
  EmptyState,
  ErrorState,
  LazyList,
  Screen,
  ScreenHeader,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { paymentParams } from '@/money/payments/filters';
import { PaymentFilters } from '@/money/payments/PaymentFilters';
import { PaymentItem, PaymentTotals } from '@/payments';
import { periodTotals } from '@/core/lib/money/money-reads';
import { ListEmptySlot } from '@/core/ui/feedback/ListEmptySlot';

const keyOf = (p: PaymentView) => p.id;
// Keyed by payment: receipt viewers hold state (open, loading) a recycled row must not keep.
const renderPayment = ({ item }: { item: PaymentView }) => (
  <PaymentItem key={item.id} payment={item} />
);

/** Read-only: editing or voiding stays on the web. */
export function PaymentsScreen() {
  const { color } = useTheme();
  const [kind, setKind] = useState<PaymentKind | 'all'>('all');
  const [month, setMonth] = useState('all');
  const list = usePagedList<PaymentView>({ path: '/payments', params: paymentParams(kind, month) });
  const totals = periodTotals(list.data?.pages[0]);
  return (
    <Screen list>
      <ScreenHeader
        title={t.mobileMoney.paymentsTitle}
        size="h2"
        connecting
        count={list.data ? list.total : undefined}
        leading={<BackButton onPress={() => router.back()} />}
      />
      <PaymentFilters kind={kind} month={month} onKind={setKind} onMonth={setMonth} />
      <LazyList
        paged={list}
        keyExtractor={keyOf}
        renderItem={renderPayment}
        ListHeaderComponent={<PaymentTotals totals={totals} />}
        ListFooterComponent={
          list.data ? (
            <AppText
              style={{
                paddingTop: 12,
                fontFamily: type.ui[400],
                fontSize: type.size.xs,
                color: color.ink3,
              }}
            >
              {t.mobileMoney.webOnlyEdit}
            </AppText>
          ) : null
        }
        ListEmptyComponent={
          <ListEmptySlot
            loaded={list.data !== undefined}
            failed={list.isError}
            empty={<EmptyState title={t.mobileMoney.paymentsEmpty} />}
            error={<ErrorState onRetry={list.refresh} />}
          />
        }
      />
    </Screen>
  );
}
