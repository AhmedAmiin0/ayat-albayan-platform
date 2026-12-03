import { knownApiCode } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { ReceiptUploadError } from '@/core/lib/receipts/upload-receipt';

const messages: Record<string, string | undefined> = { ...t.assistants.error };

export function assistantsErrorText(error: unknown): string {
  if (error instanceof ReceiptUploadError) return t.payments.mobile.uploadFailed;
  if (error instanceof TypeError) return t.mobileFinance.offline;
  const code = knownApiCode(error, messages);
  return (code ? messages[code] : undefined) ?? t.common.error;
}

/** Unknown keys fall back to a generic check-this-value text. */
export function fieldError(key: string | undefined): string | undefined {
  if (key === undefined) return undefined;
  return messages[key] ?? t.assistants.error.invalid;
}
