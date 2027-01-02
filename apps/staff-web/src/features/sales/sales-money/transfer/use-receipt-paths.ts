import { useUploadOnce } from '@/features/finance/payments';
import { type Bind, receiptFromChat, uploadSalesReceipt } from '@/features/sales/sales-money/api';
import type { ReceiptChoice } from './receipt';

type ChatChoice = ReceiptChoice & { kind: 'chat' };
interface Payment {
  subscriptionId: string;
  clientRequestId: string;
}

/** By the choice itself: a form opened again during a save goes on with that save's choices. */
const copies = new WeakMap<ChatChoice, { clientRequestId: string; path: string }>();

/**
 * The stored paths of a payment's receipts. A retry sends the same ones; the next payment stores
 * its own, because a stored file belongs to one payment (409 attachment_in_use).
 */
export function useReceiptPaths(bind: Bind) {
  const uploadOnce = useUploadOnce((input) => uploadSalesReceipt({ ...input, bind }));

  const copyOnce = async (choice: ChatChoice, clientRequestId: string): Promise<string> => {
    // The copy made when it was picked goes with the first payment that is sent.
    const sent = copies.get(choice) ?? { clientRequestId, path: choice.path };
    const { subscriptionId, messageId } = choice;
    const path =
      sent.clientRequestId === clientRequestId
        ? sent.path
        : (await receiptFromChat({ subscriptionId, messageId, ...bind })).receipt_path;
    copies.set(choice, { clientRequestId, path });
    return path;
  };

  return async (choices: readonly ReceiptChoice[], payment: Payment): Promise<string[]> => {
    const { subscriptionId, clientRequestId } = payment;
    const paths: string[] = [];
    for (const choice of choices)
      paths.push(
        choice.kind === 'chat'
          ? await copyOnce(choice, clientRequestId)
          : await uploadOnce(subscriptionId, choice.file, clientRequestId),
      );
    return [...new Set(paths)];
  };
}
