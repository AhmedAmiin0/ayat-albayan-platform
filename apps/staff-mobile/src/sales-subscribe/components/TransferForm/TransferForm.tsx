import { View } from 'react-native';
import { t, Button, Field, ErrorLine } from '@ab/mobile-kit';
import { PaidDayPicker } from '@/core/ui/form/PaidDayPicker';
import { AmountField, ShortfallNote } from '@/payments';
import { SalesReceiptField } from '@/sales-subscribe/components/SalesReceiptField';
import type { TransferFormProps } from './TransferForm.types';
import { useTransferForm } from './use-transfer-form';

/** Currency is the package's, never asked; a refused save keeps everything entered. */
export function TransferForm(props: TransferFormProps) {
  const v = useTransferForm(props);
  const { sub, bind, gone } = props;
  const m = t.salesMoney;
  return (
    <View style={{ gap: 20 }}>
      <SalesReceiptField
        target={{ studentId: sub.student.id, subscriptionId: sub.id, bind }}
        value={v.draft.attachments}
        onChange={v.setAttachments}
      />
      <AmountField
        value={v.draft.amountText}
        onChange={(amountText) => v.set({ amountText })}
        currency={sub.currency}
        error={v.errors.amount}
      />
      <ShortfallNote amountText={v.draft.amountText} due={sub.due} currency={sub.currency} />
      <PaidDayPicker
        daysAgo={v.draft.daysAgo}
        onChange={(daysAgo) => v.set({ daysAgo })}
        now={v.now}
      />
      <Field
        label={m.note}
        value={v.draft.note}
        onChangeText={(note) => v.set({ note })}
        maxLength={500}
        multiline
      />
      {v.problem ? <ErrorLine message={v.problem} /> : null}
      <Button
        label={v.saving ? m.saving : m.saveTransfer}
        busy={v.saving}
        disabled={gone}
        onPress={v.submit}
      />
    </View>
  );
}
