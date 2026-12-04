import type { SalesChatReceipt } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { attachmentsFull, withAttachment, withoutAttachment } from '@/payments';
import { useCopyChatReceipt } from '@/sales-subscribe/receipts/chat-receipts';
import { salesErrorText } from '@/sales-subscribe/lib/sales-errors';
import type { ReceiptChoice } from '@/sales-subscribe/lib/transfer-form';
import type { SalesReceiptFieldProps } from './SalesReceiptField.types';

export function useSalesReceiptField({ target, value, onChange }: SalesReceiptFieldProps) {
  const [browsing, setBrowsing] = useState(false);
  const copy = useCopyChatReceipt();
  const add = (item: ReceiptChoice) => onChange(withAttachment(value, item));
  const fromChat = (item: SalesChatReceipt) => {
    // Already in the list: another copy would only be a second object of the same file.
    if (value.some((a) => a.kind === 'chat' && a.messageId === item.message_id)) {
      setBrowsing(false);
      return;
    }
    copy.mutate(
      { subscriptionId: target.subscriptionId, messageId: item.message_id, ...target.bind },
      {
        onSuccess: (r) => {
          setBrowsing(false);
          add({ kind: 'chat', messageId: item.message_id, path: r.receipt_path });
        },
      },
    );
  };
  return {
    m: t.salesMoney,
    target,
    value,
    full: attachmentsFull(value),
    browsing,
    toggle: () => setBrowsing((b) => !b),
    busyId: copy.isPending ? copy.variables.messageId : undefined,
    fromChat,
    fromPhoto: (receipt: Receipt) => add({ kind: 'file', receipt }),
    remove: (i: number) => onChange(withoutAttachment(value, i)),
    error: copy.isError ? salesErrorText(copy.error) : null,
  };
}
