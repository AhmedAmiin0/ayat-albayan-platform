import {
  t,
  BackButton,
  EmptyState,
  ErrorState,
  ltr,
  Screen,
  ScreenHeader,
  KeyboardScroll,
  Notice,
} from '@ab/mobile-kit';
import { OpenPackagePicker } from '@/sales-subscribe/components/OpenPackagePicker';
import { TransferDone } from '@/sales-subscribe/components/TransferDone';
import { bookedText } from '@/sales-subscribe/lib/package-text';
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
        {v.others.booked.map((payment) => (
          <Notice key={payment.id} message={bookedText(payment)} />
        ))}
        {v.done ? (
          <TransferDone payment={v.done.payment} earlier={v.done.earlier} onDone={v.back} />
        ) : null}
        {v.done && v.others.entered ? (
          <OpenPackagePicker packages={v.packages} value={v.sub} onChange={v.pick} hideDue />
        ) : null}
        {v.phase === 'failed' ? <ErrorState onRetry={v.retry} /> : null}
        {v.phase === 'nothing' ? <EmptyState title={v.nothing} /> : null}
        {v.phase === 'owed' ? <OwedTransfer view={v} /> : null}
      </KeyboardScroll>
    </Screen>
  );
}
