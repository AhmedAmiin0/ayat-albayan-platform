import { isPackageEnded } from '@ab/shared';
import { studentStatusStyle } from '@ab/money';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import {
  Button,
  buttonVariants,
  Cartouche,
  PageHead,
  StatusChip,
  TabPanel,
  Tabs,
  Toast,
  t,
  HeadActions,
} from '@ab/web-kit';
import { GuardianEditDialog } from '@/features/people/guardians';
import { RenewSubscriptionButton } from '@/features/finance/subscriptions';
import { StudentMeta } from '@/features/people/students/profile/StudentMeta';
import { PeopleEditActions, RemovedStudent } from '@/features/people/students/people-edit';
import { CreateAccountButton } from '@/features/people/users';
import { TestChip } from '@/features/people/test-accounts';
import { ProfileUnavailable } from './ProfileUnavailable';
import { StudentTabPanel } from './StudentTabPanel';
import type { StudentProfilePageProps } from './StudentProfilePage.types';
import { STUDENT_TABS_ID } from './student-tabs';
import { useStudentProfilePage } from './use-student-profile-page';

/** Renew leads the head only once the package ended; before that it sits in the overflow menu. */
const headOf = (ended: boolean, nodes: { renew: ReactNode; book: ReactNode }) =>
  ended ? { primary: nodes.renew, extra: nodes.book } : { primary: nodes.book, extra: nodes.renew };

/** R-STU-04, R-STU-05: the head and meta stay, one area below them at a time. */
export function StudentProfilePage(props: StudentProfilePageProps) {
  const v = useStudentProfilePage(props);
  const student = v.query.data;
  if (v.removed) return <RemovedStudent notice={v.removed} />;
  if (!student) return <ProfileUnavailable error={v.query.error} onRetry={v.retry} />;
  const book = (
    <Link
      to="/admin/book"
      search={{ studentId: student.id }}
      className={buttonVariants({ variant: 'secondary' })}
    >
      {t.booking.open}
    </Link>
  );
  const ended = isPackageEnded(student.status);
  const head = headOf(ended, {
    renew: <RenewSubscriptionButton student={student} primary={ended} />,
    book,
  });

  return (
    <>
      <PageHead className="mb-3">
        <Cartouche>{student.name}</Cartouche>
        <StatusChip
          {...studentStatusStyle[student.status]}
          label={t.enums.studentStatus[student.status]}
        />
        <TestChip when={student.is_test} />
        <HeadActions
          primary={head.primary}
          more={
            <>
              {head.extra}
              <Link
                to="/admin/students/$studentId/reports"
                params={{ studentId: student.id }}
                className={buttonVariants({ variant: 'secondary' })}
              >
                {t.reports.history}
              </Link>
              <Button type="button" variant="secondary" onClick={v.openGuardian}>
                {t.guardians.edit}
              </Button>
              <CreateAccountButton student={student} />
            </>
          }
        />
      </PageHead>
      <PeopleEditActions studentId={student.id} onRemoved={v.setRemoved} />
      <StudentMeta student={student} />
      <Tabs
        label={t.students.tabs.label}
        tabs={v.tabs}
        value={v.tab}
        onChange={props.onTab}
        idPrefix={STUDENT_TABS_ID}
      />
      <TabPanel idPrefix={STUDENT_TABS_ID} value={v.tab}>
        <StudentTabPanel student={student} tab={v.tab} canWrite={v.canWrite} />
      </TabPanel>
      {v.editGuardian && (
        <GuardianEditDialog
          guardianId={student.guardian_id}
          onClose={v.closeGuardian}
          onDone={v.guardianDone}
        />
      )}
      {v.notice && <Toast message={v.notice} onDismiss={v.dismiss} />}
    </>
  );
}
