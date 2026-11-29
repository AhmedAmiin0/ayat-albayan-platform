import { assistantStatementRoutes, type SignedUpload } from '@ab/shared';
import { call } from '@ab/mobile-kit';
import { uploadSigned } from '@/core/lib/http/upload-slot';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { ReceiptUploadError } from '@/core/lib/receipts/upload-receipt';
import { routePath } from '@ab/core';

/**
 * POST /assistant-pay/receipt-upload-url ({assistantId, mime, size}, as the web), then the signed
 * upload straight into the private bucket. Resolves the path sent with the statement's pay.
 */
export async function uploadStatementReceipt(
  assistantId: string,
  receipt: Receipt,
): Promise<string> {
  const signed = await call<SignedUpload>({
    method: 'POST',
    path: routePath(assistantStatementRoutes.receiptUploadUrl),
    body: {
      assistantId,
      mime: receipt.mime,
      size: receipt.size,
    },
  });
  const { error } = await uploadSigned(signed, { body: receipt.bytes, contentType: receipt.mime });
  if (error) throw new ReceiptUploadError(error.message);
  return signed.path;
}
