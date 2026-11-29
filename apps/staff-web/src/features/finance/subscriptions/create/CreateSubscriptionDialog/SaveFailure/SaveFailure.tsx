import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions/format';
import { OpenPackageAlert } from '@/features/finance/subscriptions/create/OpenPackageAlert';
import type { SaveFailureProps } from './SaveFailure.types';

/** Why the package was not saved; a refusal over an open package says what to do about it. */
export function SaveFailure({ error, studentName, onStartFrom, onCancelUnpaid }: SaveFailureProps) {
  const text = apiErrorText(error, { ...t.subscriptions.error, ...t.packagePayment.error });
  return (
    <OpenPackageAlert
      error={error}
      text={text}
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
