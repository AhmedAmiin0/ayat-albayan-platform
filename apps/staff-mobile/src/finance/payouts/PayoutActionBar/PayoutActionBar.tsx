import { View } from 'react-native';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { ButtonRow } from '@/core/ui/actions';
import type { PayoutActionBarProps } from './PayoutActionBar.types';
import { PayoutAsk } from './PayoutAsk';
import { usePayoutActionBar } from './use-payout-action-bar';

/** As the web: approve and reopen ask once; unpay asks why; pay opens the form. */
export function PayoutActionBar(props: PayoutActionBarProps) {
  const s = usePayoutActionBar(props);
  if (s.askProps) return <PayoutAsk {...s.askProps} />;
  const button = {
    approve: (
      <Button key="approve" label={t.payouts.approve} onPress={() => s.setAsking('approve')} />
    ),
    pay: <Button key="pay" label={t.finance.confirmPaid} onPress={props.onPay} />,
    reopen: (
      <Button
        key="reopen"
        variant="secondary"
        label={t.finance.reopen}
        onPress={() => s.setAsking('reopen')}
      />
    ),
    unpay: (
      <Button
        key="unpay"
        variant="danger"
        label={t.finance.unpay}
        onPress={() => s.setAsking('unpay')}
      />
    ),
    receipt: (
      <Button
        key="receipt"
        variant="secondary"
        label={t.earnings.viewReceipt}
        onPress={s.openReceipt}
      />
    ),
  };
  return (
    <View style={{ gap: 8 }}>
      {s.primary.map((a) => button[a])}
      <ButtonRow>{s.rest.map((a) => button[a])}</ButtonRow>
      {s.receiptError ? <ErrorLine message={t.mobileFinance.payouts.receiptFailed} /> : null}
    </View>
  );
}
