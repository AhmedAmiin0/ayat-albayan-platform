import { knownApiCode } from '@ab/client-core';
import { ApiError, t } from '@ab/mobile-kit';
import { z } from 'zod';
import { isOffline } from '@/core/lib/money/payment-errors';
import { ReceiptUploadError } from '@/core/lib/receipts/upload-receipt';

// The custom package price is below the admin's lowest amount.
const messages: Record<string, string | undefined> = {
  ...t.salesMoney.error,
  discount_too_large: t.paymentLinks.error.discount_too_large,
};

const currencyBody = z.object({ currency: z.string() });

const currencyOf = (error: unknown): string | undefined =>
  error instanceof ApiError ? currencyBody.safeParse(error.body).data?.currency : undefined;

/**
 * What the sales money screens say when a call failed: the API's code in her words
 * (not_your_student, media_expired, start_date_*, attachment_*…; currency_mismatch names the
 * package's), an honest «no answer» offline, else generic.
 */
export function salesErrorText(error: unknown): string {
  if (error instanceof ReceiptUploadError) return t.payments.mobile.uploadFailed;
  if (isOffline(error)) return t.payments.mobile.offline;
  const text = messages[knownApiCode(error, messages) ?? ''];
  if (text === undefined) return t.salesMoney.error.generic;
  const currency = currencyOf(error);
  return currency === undefined ? text : text.replace('{currency}', currency);
}
