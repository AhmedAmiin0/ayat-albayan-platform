import { Button, t } from '@ab/web-kit';
import { ShortfallNote } from '@/features/finance/payments';
import { currencySymbol, packageName, studentLabel } from '@/features/finance/subscriptions';
import { dueLine } from '@/features/sales/sales-money/transfer/due-line';
import { PackageActions } from '@/features/sales/sales-money/transfer/PackageActions';
import { ReceiptChooser } from '@/features/sales/sales-money/transfer/ReceiptChooser';
import { TransferFields } from '@/features/sales/sales-money/transfer/TransferFields';
import type { TransferEntryProps } from './TransferEntry.types';

/** The transfer of one package: what is due, what else can be done with it, and the entry. */
export function TransferEntry(props: TransferEntryProps) {
  const { sub, form, bind, today, onClose, onBookCourse } = props;
  return (
    <>
      <p className="text-sm text-ink-2">
        {t.salesMoney.packageFor.replace('{student}', studentLabel(sub.student))} ·{' '}
        {packageName(sub)} · {dueLine(sub)}
      </p>
      <PackageActions
        sub={sub}
        own={!bind.phone}
        chat={props.chat}
        onCancelled={onClose}
        onLinked={onClose}
      />
      {onBookCourse && (
        <Button
          type="button"
          variant="secondary"
          className="justify-self-start"
          onClick={onBookCourse}
        >
          {t.booking.bookCourseDays}
        </Button>
      )}
      <ReceiptChooser
        sub={sub}
        value={props.attachments}
        onChange={props.setAttachments}
        maxBytes={props.maxBytes}
        bind={bind}
      />
      <TransferFields
        form={form}
        set={props.setForm}
        packageCurrency={sub.currency}
        today={today}
        amountError={props.amountError}
        dayError={props.dayError}
      />
      {!props.saving && (
        <ShortfallNote
          amount={form.amount}
          due={sub.due}
          currencyLabel={currencySymbol(sub.currency)}
        />
      )}
    </>
  );
}
