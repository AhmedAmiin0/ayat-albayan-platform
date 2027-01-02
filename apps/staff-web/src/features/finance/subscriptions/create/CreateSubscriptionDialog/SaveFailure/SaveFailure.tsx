import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { OpenPackageAlert } from '@/features/finance/subscriptions/create/OpenPackageAlert';
import { failureText } from './failure-text';
import type { SaveFailureProps } from './SaveFailure.types';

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
