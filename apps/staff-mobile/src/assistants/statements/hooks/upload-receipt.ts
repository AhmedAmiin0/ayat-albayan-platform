import { routePath } from '@ab/core';
import { assistantStatementRoutes, type SignedUpload } from '@ab/shared';
import { call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';
import type { Receipt } from '@/core/lib/receipts/receipt';

/**
 * POST /assistant-pay/receipt-upload-url ({assistantId, mime, size}, as the web), then the signed
 * upload straight into the private bucket. Resolves the path sent with the statement's pay.
 */
export async function uploadStatementReceipt(
  assistantId: string,
  receipt: Receipt,
): Promise<string> {
  const sign = () =>
    call<SignedUpload>({
      method: 'POST',
      path: routePath(assistantStatementRoutes.receiptUploadUrl),
      body: { assistantId, mime: receipt.mime, size: receipt.size },
    });
  return signedUpload({ sign, file: { body: receipt.bytes, contentType: receipt.mime } });
}
