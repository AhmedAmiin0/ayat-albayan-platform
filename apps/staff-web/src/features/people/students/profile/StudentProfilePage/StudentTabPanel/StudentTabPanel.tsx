import type { ReactNode } from 'react';
import { EntityActivity } from '@/features/reporting/activity';
import { BroughtByField } from '@/features/people/assistants';
import { AssistantsManager, StudentJoinLink } from '@/features/teaching/classroom';
import { BalanceCard } from '@/features/finance/subscriptions';
import { PricePlanSection } from '@/features/finance/price-versions';
import { StudentInvoices } from '@/features/people/students/profile/StudentInvoices';
import { StudentPayments } from '@/features/people/students/profile/StudentPayments';
import { StudentProfileForm } from '@/features/people/students/profile/StudentProfileForm';
import { StudentRecordings } from '@/features/people/students/recordings/StudentRecordings';
import { TrialDatesSection } from '@/features/teaching/booking';
import { MonitorChannel } from '@/features/teaching/student-channel';
import { CourseCardPanel } from '@/features/teaching/course-actions';
import { TestFlagSwitch } from '@/features/people/test-accounts';
import { FamilyPanel } from '@/features/people/students/profile/StudentProfilePage/FamilyPanel';
import type { StudentTab } from '@/features/people/students/profile/StudentProfilePage/student-tab.schemas';
import type { StudentTabPanelProps } from './StudentTabPanel.types';

const PANELS: Readonly<Record<StudentTab, (p: StudentTabPanelProps) => ReactNode>> = {
  course: ({ student }) => (
    <>
      <TrialDatesSection student={student} />
      <CourseCardPanel studentId={student.id} chatPhone={student.guardian.phone_e164} />
      <BalanceCard key={student.id} student={student} />
      <AssistantsManager studentId={student.id} />
      <StudentJoinLink studentId={student.id} />
    </>
  ),
  payments: ({ student }) => (
    <>
      <PricePlanSection studentId={student.id} />
      <StudentPayments studentId={student.id} />
      <StudentInvoices studentId={student.id} />
    </>
  ),
  recordings: ({ student }) => <StudentRecordings studentId={student.id} role="admin" />,
  data: ({ student, canWrite }) => (
    <>
      <StudentProfileForm
        key={student.id}
        student={student}
        chatPhone={student.guardian.phone_e164}
      />
      <BroughtByField studentId={student.id} />
      <TestFlagSwitch target="student" row={student} enabled={canWrite} />
    </>
  ),
  family: ({ student }) => <FamilyPanel student={student} />,
  chat: ({ student }) => <MonitorChannel studentId={student.id} audience="admin" />,
  activity: ({ student }) => <EntityActivity entity="students" entityId={student.id} />,
};

/** One area of the student file at a time (docs/66 §1, UX-R2-17). */
export function StudentTabPanel(props: StudentTabPanelProps) {
  return PANELS[props.tab](props);
}
