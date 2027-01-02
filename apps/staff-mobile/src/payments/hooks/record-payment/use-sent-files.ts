import { uploadOnce } from '@ab/client-core';
import { useState } from 'react';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { uploadReceipt } from '@/core/lib/receipts/upload-receipt';
import type { PaymentInput } from '@/payments/lib/optimistic';
import { useAttachmentPaths } from '@/payments/receipts/attachments';
import type { SentFiles } from './record-payment.types';

/** A payment's files go up once: its retry sends the same paths, the next payment has its own. */
export function useSentFiles() {
  const [receiptOnce] = useState(() => uploadOnce<string>());
  const attachmentPaths = useAttachmentPaths(uploadReceipt);

  return async (input: PaymentInput, clientRequestId: string): Promise<SentFiles> => {
    const { subscriptionId, receipt, attachments = [] } = input;
    const upload = async (file: Receipt) =>
      receiptOnce(`${clientRequestId} ${file.uri}`, () => uploadReceipt(subscriptionId, file));
    return {
      receipt: receipt ? await upload(receipt) : undefined,
      attachments: await attachmentPaths(subscriptionId, attachments, clientRequestId),
    };
  };
}
