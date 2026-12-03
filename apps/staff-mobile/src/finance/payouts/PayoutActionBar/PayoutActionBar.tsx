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
  return (
    <View style={{ gap: 8 }}>
      {s.primary.map((a) => (
        <Button key={a} {...s.buttons[a]} />
      ))}
      <ButtonRow>
        {s.rest.map((a) => (
          <Button key={a} {...s.buttons[a]} />
        ))}
      </ButtonRow>
      {s.receiptError ? <ErrorLine message={t.mobileFinance.payouts.receiptFailed} /> : null}
    </View>
  );
}
