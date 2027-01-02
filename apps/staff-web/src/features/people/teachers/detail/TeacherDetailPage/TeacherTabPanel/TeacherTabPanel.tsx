import type { ReactNode } from 'react';
import { EntityActivity } from '@/features/reporting/activity';
import { TeacherCalendarOwner } from '@/features/platform/google-sync';
import { RatesTable } from '@/features/people/teachers/detail/RatesTable';
import { TeacherFacts } from '@/features/people/teachers/detail/TeacherFacts';
import { TeacherStudentsPanel } from '@/features/people/teachers/detail/TeacherStudentsPanel';
import { TimeOffList } from '@/features/people/teachers/time-off/TimeOffList';
import { AvailabilityPanel } from '@/features/people/teachers/detail/TeacherDetailPage/AvailabilityPanel';
import type { TeacherTab } from '@/features/people/teachers/detail/TeacherDetailPage/teacher-tab.schemas';
import type { TeacherTabPanelProps } from './TeacherTabPanel.types';

const PANELS: Readonly<Record<TeacherTab, (p: TeacherTabPanelProps) => ReactNode>> = {
  data: ({ teacher }) => (
    <>
      <TeacherFacts teacher={teacher} />
      <TeacherCalendarOwner teacherId={teacher.id} />
      <div className="mt-7 max-w-xl">
        <RatesTable teacher={teacher} />
      </div>
    </>
  ),
  availability: ({ teacher }) => <AvailabilityPanel teacher={teacher} />,
  timeoff: ({ teacher }) => <TimeOffList teacherId={teacher.id} tz={teacher.tz} />,
  students: ({ teacher }) => <TeacherStudentsPanel teacherId={teacher.id} />,
  activity: ({ teacher }) => <EntityActivity entity="teachers" entityId={teacher.id} />,
};

/** One area of the teacher file at a time (docs/66 §1, UX-R2-74). */
export function TeacherTabPanel(props: TeacherTabPanelProps) {
  return PANELS[props.tab](props);
}
