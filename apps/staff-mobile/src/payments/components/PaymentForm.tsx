import { dueOf, type PaymentView, type SubscriptionView } from '@ab/money';
import { View } from 'react-native';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { AmountField } from './AmountField';
import { MethodField } from './MethodField';
import { AttachmentsField } from '@/payments/receipts/AttachmentsField';
import { PackagePicker } from './PackagePicker';
import { LockedFields } from '@/core/ui/form/LockedFields';
import { PaidDayPicker } from '@/core/ui/form/PaidDayPicker';
import { ShortfallNote } from './ShortfallNote';
import { type PaymentDraft, withMethod } from '@/payments/lib/payment-form';
import type { ReadState } from '@/payments/lib/read-state';
import { ReceiptPicker } from '@/core/ui/form/ReceiptPicker';
import { usePaymentForm } from '@/payments/hooks/use-payment-form';

interface Busy {
  saving: boolean;
  reading: boolean;
}

function submitLabel({ saving, reading }: Busy, draft: PaymentDraft): string {
  if (!saving) return reading ? t.common.loading : t.payments.mobile.record;
  return draft.receipt || draft.attachments.some((a) => a.kind === 'file') ? t.payments.uploading : t.common.saving;
}

interface PaymentFormProps {
  studentId: string;
  /** The package this pays: the current one, or an older one still owed money. */
  sub: SubscriptionView;
  /** payablePackages: what may be picked instead. */
  packages: SubscriptionView[];
  /** A pick, and any entry: what was entered is about the package on the screen. */
  onHold: (subscriptionId: string) => void;
  /** A payment without an answer, once its package says that so much more is paid. */
  before: Pick<PaymentView, 'amount' | 'currency'> | undefined;
  /** The last read of the balance: a new payment is sent only on current figures. */
  read: ReadState;
  onRetry: () => void;
  /** After the API recorded the payment, once this screen is in front. */
  onDone: () => void;
}

/** R-PAY-01, R-MOB-02: bank transfers take up to 5 attachments; a refused save keeps all input. */
export function PaymentForm(props: PaymentFormProps) {
  const { sub, packages, onHold, onRetry } = props;
  const v = usePaymentForm(props);
  const { draft, errors, set } = v;

  return (
    <View style={{ gap: 20 }}>
      <PackagePicker packages={packages} value={sub} disabled={v.saving} onChange={onHold} />
      <LockedFields locked={v.sending}>
        <AmountField
          value={draft.amountText}
          onChange={(amountText) => set({ amountText })}
          currency={sub.currency}
          error={errors.amount}
          locked={v.sending}
        />
        <ShortfallNote
          amountText={draft.amountText}
          due={dueOf(sub, sub.paid)}
          currency={sub.currency}
        />
        <MethodField
          value={draft.method}
          onChange={(method) => v.edit((d) => withMethod(d, method))}
          error={errors.method}
        />
        <PaidDayPicker
          daysAgo={draft.daysAgo}
          onChange={(daysAgo) => set({ daysAgo })}
          now={v.now}
        />
        {draft.method === 'bank' ? (
          <AttachmentsField
            value={draft.attachments}
            onChange={(attachments) => set({ attachments })}
          />
        ) : (
          <ReceiptPicker receipt={draft.receipt} onChange={(receipt) => set({ receipt })} />
        )}
      </LockedFields>
      {v.earlier ? <ErrorLine message={v.earlier} /> : null}
      {v.problem ? <ErrorLine message={v.problem} /> : null}
      {v.unread ? (
        <Button variant="secondary" label={t.mobile.retry} onPress={onRetry} />
      ) : (
        <Button
          label={submitLabel(v, draft)}
          onPress={v.submit}
          busy={v.saving || v.reading}
          disabled={v.closed}
        />
      )}
    </View>
  );
}
