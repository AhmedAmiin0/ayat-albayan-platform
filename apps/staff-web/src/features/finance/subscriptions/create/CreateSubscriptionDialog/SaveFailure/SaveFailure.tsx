import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions/format';
import { OpenPackageAlert } from '@/features/finance/subscriptions/create/OpenPackageAlert';
import type { SaveFailureProps } from './SaveFailure.types';

/** No answer at all (fetch's TypeError) may still be a saved package, so it says so. */
const failureText = (error: unknown): string =>
  error instanceof TypeError
    ? t.subscriptions.mobile.offline
    : apiErrorText(error, { ...t.subscriptions.error, ...t.packagePayment.error });

/** Why the package was not saved; a refusal over an open package says what to do about it. */
export function SaveFailure({ error, studentName, onStartFrom, onCancelUnpaid }: SaveFailureProps) {
  return (
    <OpenPackageAlert
      error={error}
      text={failureText(error)}
      onStartFrom={onStartFrom}
      onCancelUnpaid={onCancelUnpaid}
      action={() => (
        <Link
          to="/admin/subscriptions"
          search={{ status: 'unpaid', f_student: studentName }}
          className="text-sm font-semibold text-lapis underline underline-offset-4"
        >
          {t.openPackage.open}
        </Link>
      )}
    />
  );
}
