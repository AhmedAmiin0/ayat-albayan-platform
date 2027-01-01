import { View } from 'react-native';
import { t, Button, Field, ErrorLine } from '@ab/mobile-kit';
import { LockedFields } from '@/core/ui/form/LockedFields';
import { PaidDayPicker } from '@/core/ui/form/PaidDayPicker';
import { AmountField, ShortfallNote } from '@/payments';
import { SalesReceiptField } from '@/sales-subscribe/components/SalesReceiptField';
import type { TransferFormProps } from './TransferForm.types';
import { useTransferForm } from './use-transfer-form';

/** Currency is the package's, never asked; a refused save keeps everything entered. */
export function TransferForm(props: TransferFormProps) {
  const v = useTransferForm(props);
  return (
    <View style={{ gap: 20 }}>
      <LockedFields locked={v.saving}>
        <SalesReceiptField
          target={v.receiptFor}
          value={v.draft.attachments}
          onChange={v.setAttachments}
        />
        <AmountField
          value={v.draft.amountText}
          onChange={(amountText) => v.set({ amountText })}
          currency={v.sub.currency}
          error={v.errors.amount}
        />
        <ShortfallNote amountText={v.draft.amountText} due={v.sub.due} currency={v.sub.currency} />
        <PaidDayPicker
          daysAgo={v.draft.daysAgo}
          onChange={(daysAgo) => v.set({ daysAgo })}
          now={v.now}
        />
        <Field
          label={t.salesMoney.note}
          value={v.draft.note}
          onChangeText={(note) => v.set({ note })}
          maxLength={500}
          multiline
        />
      </LockedFields>
      {v.earlier ? <ErrorLine message={v.earlier} /> : null}
      {v.problem ? <ErrorLine message={v.problem} /> : null}
      {v.unread ? (
        <Button variant="secondary" label={t.mobile.retry} onPress={props.onRetry} />
      ) : (
        <Button label={v.label} busy={v.busy} disabled={v.gone} onPress={v.submit} />
      )}
    </View>
  );
}
