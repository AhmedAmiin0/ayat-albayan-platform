import { apiErrorText } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';

/**
 * No answer at all (fetch's TypeError) may still have been recorded: a retry is safe. A storage
 * failure is the upload.
 */
export function payErrorText(e: unknown): string {
  if (e instanceof TypeError) return t.payments.mobile.offline;
  const text = apiErrorText(e, t.earnings.error);
  const upload = text === t.common.error && e instanceof Error && e.name === 'StorageError';
  return upload ? t.payments.mobile.uploadFailed : text;
}
