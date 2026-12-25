import { salesChatReceiptCalls, salesPaymentCalls } from '@ab/client-core';
import type { SalesChatReceipt } from '@ab/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { salesKeys } from '@/core/lib/keys';
import type { ReceiptChoice } from '@/sales-subscribe/lib/transfer-form';

// The receipts the family already sent in its WhatsApp chat (R-ASST-04): their list, a short-lived
// thumbnail per image (fetched only when its row is on screen) and the copy into receipts/. `bind`: the
// chat's phone for a child not hers (chatBinding, sales.renew_any); nothing for hers.
interface Bind {
  phone?: string;
}

const chatReceipts = salesChatReceiptCalls(call);
const payments = salesPaymentCalls(call);

export function useChatReceipts(studentId: string, enabled: boolean, bind: Bind = {}) {
  return useQuery({
    queryKey: salesKeys.chatReceipts(studentId),
    queryFn: () => chatReceipts.list({ studentId, ...bind }),
    enabled: enabled && studentId !== '',
  });
}

/** An image's signed URL; none for a PDF or an expired file. Fresh for a minute (the URL is short-lived). */
export function useChatReceiptThumb(studentId: string, item: SalesChatReceipt, bind: Bind = {}) {
  const wanted = !item.expired && item.mime.startsWith('image/');
  return useQuery({
    queryKey: salesKeys.chatReceipt(studentId, item.message_id),
    queryFn: () => chatReceipts.file({ studentId, messageId: item.message_id, ...bind }),
    enabled: wanted,
    staleTime: 60_000,
  });
}

interface ChatCopyInput extends Bind {
  subscriptionId: string;
  messageId: string;
}

/**
 * POST /sales/payments/receipt-from-chat: the chosen file copied under the package; its path.
 * `onCopied` is called for every copy, also when its form has left the screen by then.
 */
export function useCopyChatReceipt(onCopied: (copy: ReceiptChoice) => void) {
  return useMutation({
    mutationKey: ['sales', 'payments', 'receipt-from-chat'],
    mutationFn: (input: ChatCopyInput) => payments.receiptFromChat(input),
    onSuccess: (copied, input) =>
      onCopied({ kind: 'chat', messageId: input.messageId, path: copied.receipt_path }),
  });
}
