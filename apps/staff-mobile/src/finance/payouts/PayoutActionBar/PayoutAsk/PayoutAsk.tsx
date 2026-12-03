import { View } from 'react-native';
import { ErrorLine } from '@ab/mobile-kit';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import { UnpayConfirm } from '@/finance/payouts/UnpayConfirm';
import type { PayoutAskProps } from './PayoutAsk.types';

/** Unpay asks why; approve and reopen ask once. */
export function PayoutAsk(props: PayoutAskProps) {
  return (
    <View style={{ gap: 8 }}>
      {props.asking === 'unpay' ? (
        <UnpayConfirm
          message={props.ask}
          busy={props.busy}
          onConfirm={props.onConfirm}
          onCancel={props.onCancel}
        />
      ) : (
        <InlineConfirm
          message={props.ask}
          confirmLabel={props.confirmLabel}
          busy={props.busy}
          onConfirm={() => props.onConfirm('')}
          onCancel={props.onCancel}
        />
      )}
      {props.error ? <ErrorLine message={props.error} /> : null}
    </View>
  );
}
