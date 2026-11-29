import { t } from '@ab/web-kit';
import { AttachmentsField } from '@/features/finance/payments/attachments/AttachmentsField';
import { ReceiptField } from '@/features/finance/payments/attachments/ReceiptField';
import type { ProofFieldsProps } from './ProofFields.types';

/** The receipt (or the invoice in its place) and, for a bank payment, the attachments. */
export function ProofFields(props: ProofFieldsProps) {
  return (
    <>
      {props.invoiceId ? (
        <p className="text-sm text-ink-2">{t.finance.invoiceAsReceipt}</p>
      ) : (
        <ReceiptField file={props.file} onChange={props.onFile} error={props.problem} />
      )}
      {props.bank && (
        <AttachmentsField
          files={props.attachments}
          onChange={props.onAttachments}
          maxBytes={props.maxBytes}
        />
      )}
    </>
  );
}
