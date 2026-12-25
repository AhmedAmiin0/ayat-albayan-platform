import {
  t,
  BackButton,
  EmptyState,
  ErrorState,
  ltr,
  Screen,
  ScreenHeader,
  KeyboardScroll,
} from '@ab/mobile-kit';
import { TransferDone } from '@/sales-subscribe/components/TransferDone';
import { OwedTransfer } from './OwedTransfer';
import { useSalesTransferScreen } from './use-sales-transfer-screen';

/** Bank transfer for her owed package (R-ASST-04); a paid trial makes the student subscribed. */
export function SalesTransferScreen() {
  const v = useSalesTransferScreen();
  return (
    <Screen>
      <KeyboardScroll
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 20, paddingHorizontal: 16, paddingBottom: 32 }}
        keyboardDismissMode="on-drag"
      >
        <ScreenHeader
          title={t.salesMoney.stepTransfer}
          {...(v.sub ? { subtitle: `${v.sub.student.name} · ${ltr(v.sub.student.code)}` } : {})}
          leading={<BackButton onPress={v.back} />}
        />
        {v.done ? <TransferDone payment={v.done} onDone={v.back} /> : null}
        {v.phase === 'failed' ? <ErrorState onRetry={v.retry} /> : null}
        {v.phase === 'nothing' ? <EmptyState title={v.nothing} /> : null}
        {v.phase === 'owed' ? <OwedTransfer view={v} /> : null}
      </KeyboardScroll>
    </Screen>
  );
}
