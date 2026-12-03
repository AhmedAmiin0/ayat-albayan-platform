import { salesPaymentCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';
import type { Receipt } from '@/core/lib/receipts/receipt';

const payments = salesPaymentCalls(call);

/**
 * The admin's upload (payments/upload-receipt) through the salesperson's endpoint: POST
 * /sales/payments/receipt-upload-url (her student's package only), then the signed upload into the
 * private `receipts` bucket. Resolves the path for POST /sales/payments.
 */
export async function uploadSalesReceipt(
  subscriptionId: string,
  receipt: Receipt,
  bind: { phone?: string } = {},
): Promise<string> {
  const slot = { subscriptionId, mime: receipt.mime, size: receipt.size, ...bind };
  const sign = () => payments.receiptUploadUrl(slot);
  return signedUpload({ sign, file: { body: receipt.bytes, contentType: receipt.mime } });
}
