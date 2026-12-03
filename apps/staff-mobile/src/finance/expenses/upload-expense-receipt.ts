import { expenseCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';
import type { Receipt } from '@/core/lib/receipts/receipt';

const calls = expenseCalls(call);

/**
 * POST /expenses/receipt-upload-url, then the signed upload into the private `receipts` bucket
 * (receipts/expenses/…, like the web). Resolves the path to send with the expense.
 */
export async function uploadExpenseReceipt(receipt: Receipt): Promise<string> {
  const sign = () => calls.receiptUploadUrl({ mime: receipt.mime, size: receipt.size });
  return signedUpload({ sign, file: { body: receipt.bytes, contentType: receipt.mime } });
}
