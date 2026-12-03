import { isPackageEnded } from '@ab/shared';
import { studentStatusStyle } from '@ab/money';
import { Link } from '@tanstack/react-router';
import {
  Button,
  buttonVariants,
  Cartouche,
  PageHead,
  StatusChip,
  t,
  HeadActions,
} from '@ab/web-kit';
import { RenewSubscriptionButton } from '@/features/finance/subscriptions';
import { CreateAccountButton } from '@/features/people/users';
import { TestChip } from '@/features/people/test-accounts';
import { BookLink } from './BookLink';
import type { StudentHeadProps } from './StudentHead.types';

/** Renew leads the head only once the package ended; before that it sits in the overflow menu. */
export function StudentHead({ student, onEditGuardian }: StudentHeadProps) {
  const ended = isPackageEnded(student.status);
  return (
    <PageHead className="mb-3">
      <Cartouche>{student.name}</Cartouche>
      <StatusChip
        {...studentStatusStyle[student.status]}
        label={t.enums.studentStatus[student.status]}
      />
      <TestChip when={student.is_test} />
      <HeadActions
        primary={
          ended ? (
            <RenewSubscriptionButton student={student} primary />
          ) : (
            <BookLink studentId={student.id} />
          )
        }
        more={
          <>
            {ended ? (
              <BookLink studentId={student.id} />
            ) : (
              <RenewSubscriptionButton student={student} primary={false} />
            )}
            <Link
              to="/admin/students/$studentId/reports"
              params={{ studentId: student.id }}
              className={buttonVariants({ variant: 'secondary' })}
            >
              {t.reports.history}
            </Link>
            <Button type="button" variant="secondary" onClick={onEditGuardian}>
              {t.guardians.edit}
            </Button>
            <CreateAccountButton student={student} />
          </>
        }
      />
    </PageHead>
  );
}
