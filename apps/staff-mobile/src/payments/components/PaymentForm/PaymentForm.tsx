import { dueOf } from '@ab/money';
import { View } from 'react-native';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { PaidDayPicker } from '@/core/ui/form/PaidDayPicker';
import { AmountField } from '@/payments/components/AmountField';
import { PackagePicker } from '@/payments/components/PackagePicker';
import { ShortfallNote } from '@/payments/components/ShortfallNote';
import { payablePackages } from '@/payments/lib/payment-form';
import { MethodField } from './MethodField';
import { submitLabel } from './payment-form-labels';
import type { PaymentFormProps } from './PaymentForm.types';
import { PaymentProof } from './PaymentProof';
import { usePaymentForm } from './use-payment-form';

/** R-PAY-01, R-MOB-02: bank transfers take up to 5 attachments; a refused save keeps all input. */
export function PaymentForm(props: PaymentFormProps) {
  const form = usePaymentForm(props);
  if (!form) return null;
  return (
    <View style={{ gap: 20 }}>
      <PackagePicker
        packages={payablePackages(props.balance)}
        value={form.sub}
        onChange={(subscriptionId) => form.set({ subscriptionId })}
      />
      <AmountField
        value={form.draft.amountText}
        onChange={(amountText) => form.set({ amountText })}
        currency={form.sub.currency}
        error={form.errors.amount}
      />
      <ShortfallNote
        amountText={form.draft.amountText}
        due={dueOf(form.sub, form.sub.paid)}
        currency={form.sub.currency}
      />
      <MethodField value={form.draft.method} error={form.errors.method} onPick={form.pickMethod} />
      <PaidDayPicker
        daysAgo={form.draft.daysAgo}
        onChange={(daysAgo) => form.set({ daysAgo })}
        now={form.now}
      />
      <PaymentProof draft={form.draft} onChange={form.set} />
      {form.failure ? <ErrorLine message={form.failure} /> : null}
      {props.offline ? (
        <Button variant="secondary" label={t.mobile.retry} onPress={props.onRetry} />
      ) : (
        <Button
          label={submitLabel(form.record.isPending, form.draft)}
          onPress={form.submit}
          busy={form.record.isPending}
        />
      )}
    </View>
  );
}
