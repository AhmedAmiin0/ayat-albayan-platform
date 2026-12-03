import { paymentCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';
import type { Receipt } from './receipt';

/**
 * POST /payments/receipt-upload-url, then the signed upload (docs/11 §3, P6): the API picks and
 * signs the path ({subscription_id}/{uuid}.{ext}); the file goes straight into the private
 * `receipts` bucket through the app's own Supabase URL. Resolves the path for POST /payments.
 */
export async function uploadReceipt(subscriptionId: string, receipt: Receipt): Promise<string> {
  const slot = { subscriptionId, mime: receipt.mime, size: receipt.size };
  const sign = () => paymentCalls(call).receiptUploadUrl(slot);
  return signedUpload({ sign, file: { body: receipt.bytes, contentType: receipt.mime } });
}
