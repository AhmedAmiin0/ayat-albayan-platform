import { isPackageEnded } from '@ab/shared';
import { TabPanel, Tabs, Toast, t } from '@ab/web-kit';
import { GuardianEditDialog } from '@/features/people/guardians/GuardianEditForm';
import { RenewSubscriptionButton } from '@/features/finance/subscriptions/create/RenewSubscriptionButton';
import { StudentMeta } from '@/features/people/students/profile/StudentMeta';
import { PeopleEditActions, RemovedStudent } from '@/features/people/students/people-edit';
import { ProfileUnavailable } from './ProfileUnavailable';
import { StudentHead } from './StudentHead';
import { StudentTabPanel } from './StudentTabPanel';
import type { StudentProfilePageProps } from './StudentProfilePage.types';
import { STUDENT_TABS_ID } from './student-tabs';
import { useStudentProfilePage } from './use-student-profile-page';

/** R-STU-04, R-STU-05: the head and meta stay, one area below them at a time. */
export function StudentProfilePage(props: StudentProfilePageProps) {
  const v = useStudentProfilePage(props);
  const student = v.query.data;
  if (v.removed) return <RemovedStudent notice={v.removed} />;
  if (!student) return <ProfileUnavailable error={v.query.error} onRetry={v.retry} />;

  return (
    <>
      <RenewSubscriptionButton
        key={student.id}
        student={student}
        primary={isPackageEnded(student.status)}
      >
        {(renew) => <StudentHead student={student} renew={renew} onEditGuardian={v.openGuardian} />}
      </RenewSubscriptionButton>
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
