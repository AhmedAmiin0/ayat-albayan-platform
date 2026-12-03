import { apiErrorCode, UploadError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';

const messages: Record<string, string | undefined> = t.earnings.error;

function localFailure(error: unknown): string | undefined {
  if (error instanceof UploadError) return t.payments.mobile.uploadFailed;
  return error instanceof TypeError ? t.payments.mobile.offline : undefined;
}

function apiFailure(error: unknown): string | undefined {
  const code = apiErrorCode(error);
  return code === null ? undefined : messages[code];
}

/** The pay form's failure line (a lost reply is safe to retry: same clientRequestId). */
export function earningsErrorText(error: unknown): string {
  return localFailure(error) ?? apiFailure(error) ?? t.common.error;
}
