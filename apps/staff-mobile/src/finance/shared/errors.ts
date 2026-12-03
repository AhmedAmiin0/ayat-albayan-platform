import { knownApiCode, UploadError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';

const messages: Record<string, string | undefined> = {
  ...t.earnings.error,
  ...t.payouts.error,
  ...t.finance.error,
  ...t.payments.error,
  reason_required: t.finance.reasonRequired,
};

/** What a finance action says when it failed; the list behind it is unchanged. */
export function financeErrorText(error: unknown): string {
  if (error instanceof UploadError) return t.payments.mobile.uploadFailed;
  if (error instanceof TypeError) return t.mobileFinance.offline;
  return messages[knownApiCode(error, messages) ?? ''] ?? t.common.error;
}
