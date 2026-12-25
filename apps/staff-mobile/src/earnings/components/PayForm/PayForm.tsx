import { Button, ErrorLine, FilterPills, FormLabel, t } from '@ab/mobile-kit';
import { View } from 'react-native';
import { Note } from '@/core/ui/feedback/Note';
import { PaidDayPicker } from '@/core/ui/form/PaidDayPicker';
import { ReceiptPicker } from '@/core/ui/form/ReceiptPicker';
import { AmountField } from '@/payments';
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
      <AmountField
        value={draft.amountText}
        onChange={(amountText) => set({ amountText })}
        currency="EGP"
        error={errors.amount}
      />
      <View style={{ gap: 6 }}>
        <FormLabel>{t.payments.method}</FormLabel>
        <FilterPills
          role="radiogroup"
          accessibilityLabel={t.payments.method}
          items={v.methods}
          value={draft.method ?? ''}
          onChange={v.pickMethod}
        />
        {errors.method ? <ErrorLine message={errors.method} /> : null}
      </View>
      <PaidDayPicker daysAgo={draft.daysAgo} onChange={(daysAgo) => set({ daysAgo })} now={v.now} />
      <ReceiptPicker receipt={draft.receipt} onChange={(receipt) => set({ receipt })} />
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
