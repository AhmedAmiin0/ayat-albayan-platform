import { ReceiptPicker } from '@/core/ui/form/ReceiptPicker';
import { AttachmentsField } from '@/payments/receipts/AttachmentsField';
import type { PaymentProofProps } from './PaymentProof.types';

/** A bank transfer takes attachments; any other method one optional slip photo. */
export function PaymentProof({ draft, onChange }: PaymentProofProps) {
  return draft.method === 'bank' ? (
    <AttachmentsField
      value={draft.attachments}
      onChange={(attachments) => onChange({ attachments })}
    />
  ) : (
    <ReceiptPicker receipt={draft.receipt} onChange={(receipt) => onChange({ receipt })} />
  );
}
