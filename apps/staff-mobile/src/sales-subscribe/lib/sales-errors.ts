import { ApiError, t } from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';
import { ReceiptUploadError } from '@/core/lib/receipts/upload-receipt';
import { salesErrorBodySchema, type SalesErrorBody } from './sales-error-body.schemas';

// The custom package price is below the admin's lowest amount.
const messages: Record<string, string | undefined> = {
  ...t.salesMoney.error,
  discount_too_large: t.paymentLinks.error.discount_too_large,
};

const NO_BODY: SalesErrorBody = { issues: [] };

function bodyOf(error: unknown): SalesErrorBody {
  return (
    salesErrorBodySchema.safeParse(error instanceof ApiError ? error.body : null).data ?? NO_BODY
  );
}

/** `{ code }`, else the first known zod issue of `validation_failed` (too_many_attachments…). */
function codeOf(body: SalesErrorBody): string | undefined {
  return (
    body.code ??
    body.issues.map((i) => i?.message).find((m) => m !== undefined && messages[m] !== undefined)
  );
}

/**
 * What the sales money screens say when a call failed: the API's code in her words
 * (not_your_student, media_expired, start_date_*, attachment_*…; currency_mismatch names the
 * package's), an honest «no answer» offline, else generic.
 */
export function salesErrorText(error: unknown): string {
  if (error instanceof ReceiptUploadError) return t.payments.mobile.uploadFailed;
  if (isOffline(error)) return t.payments.mobile.offline;
  const body = bodyOf(error);
  const { currency } = body;
  const code = codeOf(body);
  const text = code === undefined ? undefined : messages[code];
  if (text === undefined) return t.salesMoney.error.generic;
  return currency === undefined ? text : text.replace('{currency}', currency);
}
