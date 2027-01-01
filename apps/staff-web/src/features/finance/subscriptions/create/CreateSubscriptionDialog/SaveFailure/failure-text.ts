import { t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions/format';

/** No answer at all (fetch's TypeError) may still be a saved package, so it says so. */
export const failureText = (error: unknown): string =>
  error instanceof TypeError
    ? t.subscriptions.mobile.offline
    : apiErrorText(error, { ...t.subscriptions.error, ...t.packagePayment.error });
