import { knownApiCode } from '@ab/client-core';
import { ApiError, t } from '@ab/mobile-kit';
import { z } from 'zod';
import { ReceiptUploadError } from '@/core/lib/receipts/upload-receipt';

const messages: Record<string, string | undefined> = t.payments.error;
const currencyBody = z.object({ currency: z.string() });

/**
 * No answer at all: React Native's fetch rejects with «TypeError: Network request failed». The app
 * has no NetInfo, so this is how «offline» is known (an HTTP error is an ApiError instead).
 */
export function isOffline(error: unknown): boolean {
  return error instanceof TypeError;
}

/** What the payment form says when recording failed. The list behind it has already rolled back. */
export function paymentErrorText(error: unknown): string {
  if (error instanceof ReceiptUploadError) return t.payments.mobile.uploadFailed;
  if (isOffline(error)) return t.payments.mobile.offline;
  return error instanceof ApiError ? apiErrorText(error) : t.common.error;
}

function apiErrorText(error: ApiError): string {
  const text = messages[knownApiCode(error, messages) ?? ''];
  if (text === undefined) return t.common.error;
  return text.replace('{currency}', currencyBody.safeParse(error.body).data?.currency ?? '');
}

/** A payment form's failure line: offline first, else the last save's error, else none. */
export function paymentFailure(
  offline: boolean,
  save: { isError: boolean; error: unknown },
): string | undefined {
  if (offline) return t.payments.mobile.offline;
  return save.isError ? paymentErrorText(save.error) : undefined;
}
