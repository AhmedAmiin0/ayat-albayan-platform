import { studentStatusStyle } from '@ab/money';
import { isPackageEnded } from '@ab/shared';
import { Link } from '@tanstack/react-router';
import {
  Button,
  buttonVariants,
  Cartouche,
  HeadActions,
  PageHead,
  StatusChip,
  t,
} from '@ab/web-kit';
import { TestChip } from '@/features/people/test-accounts';
import { CreateAccountButton } from '@/features/people/users';
import { BookLink } from './BookLink';
import type { StudentHeadProps } from './StudentHead.types';

/**
 * The student's name, status and what can be done with the file. Renew leads only once the package
 * ended; before that it sits in the overflow menu.
 */
export function StudentHead({ student, renew, onEditGuardian }: StudentHeadProps) {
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
        primary={ended ? renew : <BookLink studentId={student.id} />}
        more={
          <>
            {ended ? <BookLink studentId={student.id} /> : renew}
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
