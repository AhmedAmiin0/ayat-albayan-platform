import { t } from '@ab/web-kit';
import { apiErrorText, moneyText } from '@/features/finance/subscriptions';

const isStorageError = (e: unknown): boolean => e instanceof Error && e.name === 'StorageError';

/** No answer (fetch's TypeError) may still be recorded: a retry is safe. Storage = the upload. */
export function payErrorText(e: unknown): string {
  if (e instanceof TypeError) return t.payments.mobile.offline;
  const text = apiErrorText(e, t.earnings.error);
  return text === t.common.error && isStorageError(e) ? t.payments.mobile.uploadFailed : text;
}

/** The ticked sessions' count and sum, else the whole balance. */
export function paySummary(selected: ReadonlyMap<string, unknown>, ceiling: number) {
  const amount = moneyText(ceiling, 'EGP');
  return selected.size > 0
    ? t.earnings.chosenSummary.replace('{count}', String(selected.size)).replace('{amount}', amount)
    : `${t.earnings.payAll}: ${amount}`;
}
