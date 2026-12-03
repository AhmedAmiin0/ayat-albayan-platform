import { teacherEarningCalls } from '@ab/client-core';
import { teacherReceiptUploadSchema } from '@ab/money';
import { call } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { signedUpload } from '@/core/lib/http/upload-slot';

const calls = teacherEarningCalls(call);

/**
 * POST /teacher-earnings/:teacherId/receipt-upload-url, then the signed upload into the private
 * `receipts` bucket ({teacher_id}/{uuid}.{ext}). Resolves the path to send with the payment.
 */
export async function uploadTeacherReceipt(teacherId: string, receipt: Receipt): Promise<string> {
  const slot = teacherReceiptUploadSchema.parse({ mime: receipt.mime, size: receipt.size });
  const sign = () => calls.receiptUploadUrl(teacherId, slot);
  return signedUpload({ sign, file: { body: receipt.bytes, contentType: receipt.mime } });
}
