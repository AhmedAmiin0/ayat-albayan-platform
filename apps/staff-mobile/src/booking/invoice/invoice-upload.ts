import { bookingExtraCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';
import type { Receipt } from '@/core/lib/receipts/receipt';

const extras = bookingExtraCalls(call);

/**
 * POST /booking/invoice-upload-url, then the signed upload: the API picks and signs the path
 * ({clientRequestId}/{uuid}.{ext}) and the file goes straight into the private `invoices` bucket.
 * `requestId` is the wizard's: the same one POST /booking sends, or the API refuses the path.
 * Resolves the path for the booking's `invoice`.
 */
export async function uploadInvoice(requestId: string, receipt: Receipt): Promise<string> {
  const slot = { clientRequestId: requestId, mime: receipt.mime, size: receipt.size };
  const sign = () => extras.invoiceUploadUrl(slot);
  return signedUpload({ sign, file: { body: receipt.bytes, contentType: receipt.mime } });
}
