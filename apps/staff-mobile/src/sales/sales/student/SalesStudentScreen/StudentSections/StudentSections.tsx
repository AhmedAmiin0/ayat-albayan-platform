import type { StudentSectionsProps } from './StudentSections.types';
import { router } from 'expo-router';
import { PeopleEditSection } from '@/students';
import { AttendanceSection } from '@/sales/sales/student/AttendanceSection';
import { FamilySection } from '@/sales/sales/family/FamilySection';
import { PackageCancelAction } from '@/sales/sales/student/PackageCancelAction';
import { ReportsSection } from '@/sales/sales/student/ReportsSection';
import { ScheduleSection } from '@/sales/sales/student/ScheduleSection';
import { StudentCourseSection } from '@/sales/sales/student/course/StudentCourseSection';
import { SubscriptionSection } from '@/sales/sales/student/SubscriptionSection';
import { TrialSection } from '@/sales/sales/student/TrialSection';

/** The file's sections under the money action, in the screen's order. */
export function StudentSections({ view, packageLink: PackageLink }: StudentSectionsProps) {
  const { data, mine, acts, phone } = view;
  const id = data.student.id;
  return (
    <>
      <FamilySection family={data.family} phone={phone} />
      <StudentCourseSection
        studentId={id}
        subscriptionId={data.current_id}
        acts={acts}
        schedule={data.schedule}
      />
      <PeopleEditSection studentId={id} onRemoved={() => router.back()} />
      <PackageCancelAction studentId={id} subscriptionId={data.current_id} />
      {PackageLink ? <PackageLink data={data} phone={phone} mine={mine} /> : null}
      <TrialSection trial={data.trial} student={mine ? data.student : null} />
      <SubscriptionSection data={data} />
      <ScheduleSection schedule={data.schedule} />
      <AttendanceSection studentId={id} attendance={data.attendance} />
      <ReportsSection studentId={id} reports={data.reports} />
    </>
  );
}
