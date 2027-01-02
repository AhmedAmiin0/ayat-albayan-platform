import { Button, ErrorLine, t } from '@ab/mobile-kit';
import { View } from 'react-native';
import { Note } from '@/core/ui/feedback/Note';
import { LockedFields } from '@/core/ui/form/LockedFields';
import { PaidDayPicker } from '@/core/ui/form/PaidDayPicker';
import { ReceiptPicker } from '@/core/ui/form/ReceiptPicker';
import { AmountField, MethodField } from '@/payments';
import type { PayFormProps } from './PayForm.types';
import { usePayForm } from './use-pay-form';

/**
 * The payment form for a teacher (admin): amount (default = what the ticked sessions owe; more
 * than that is refused here and by the API), method, day, receipt photo. A refused save keeps
 * everything.
 */
export function PayForm(props: PayFormProps) {
  const { draft, errors, set, ...v } = usePayForm(props);
  return (
    <View style={{ gap: 20 }}>
      <Note>{v.summary}</Note>
      <LockedFields locked={v.sending}>
        <AmountField
          value={draft.amountText}
          onChange={(amountText) => set({ amountText })}
          currency="EGP"
          error={errors.amount}
          locked={v.sending}
        />
        <MethodField
          value={draft.method}
          onChange={(method) => set({ method })}
          error={errors.method}
        />
        <PaidDayPicker
          daysAgo={draft.daysAgo}
          onChange={(daysAgo) => set({ daysAgo })}
          now={v.now}
        />
        <ReceiptPicker receipt={draft.receipt} onChange={(receipt) => set({ receipt })} />
      </LockedFields>
      <Note>{t.earnings.allocation}</Note>
      {v.problems.map((line) => (
        <ErrorLine key={line} message={line} />
      ))}
      {v.unread ? (
        <Button variant="secondary" label={t.mobile.retry} onPress={v.readAgain} />
      ) : (
        <Button label={v.submitLabel} onPress={v.submit} busy={v.busy} />
      )}
    </View>
  );
}
