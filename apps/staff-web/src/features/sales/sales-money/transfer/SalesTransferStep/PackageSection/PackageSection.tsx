import { Button, t } from '@ab/web-kit';
import { currencySymbol, packageName, studentLabel } from '@/features/finance/subscriptions';
import { ShortfallNote } from '@/features/finance/payments';
import { PackageActions } from '@/features/sales/sales-money/transfer/PackageActions';
import { ReceiptChooser } from '@/features/sales/sales-money/transfer/ReceiptChooser';
import { dueLine } from '@/features/sales/sales-money/transfer/due-line';
import { TransferFields } from '@/features/sales/sales-money/transfer/TransferFields';
import type { PackageSectionProps } from './PackageSection.types';

/** The picked package: its line, its actions, the receipts and the transfer fields. */
export function PackageSection({ sub, step, onClose, onBookCourse, chat }: PackageSectionProps) {
  const { bind, form } = step;
  return (
    <>
      <p className="text-sm text-ink-2">
        {t.salesMoney.packageFor.replace('{student}', studentLabel(sub.student))} ·{' '}
        {packageName(sub)} · {dueLine(sub)}
      </p>
      <PackageActions
        sub={sub}
        own={!bind.phone}
        chat={chat}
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
        value={step.attachments}
        onChange={step.setChosen}
        maxBytes={step.maxBytes}
        bind={bind}
      />
      <TransferFields
        form={form}
        set={step.patchForm}
        packageCurrency={sub.currency}
        today={step.today}
        amountError={step.amountError}
      />
      <ShortfallNote
        amount={form.amount}
        due={sub.due}
        currencyLabel={currencySymbol(sub.currency)}
      />
    </>
  );
}
