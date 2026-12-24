import type { SchedulePeriod } from '@ab/schedule';
import type { ReactElement } from 'react';
import { t } from '@ab/mobile-kit';
import { CalendarPeriod } from '@/calendar';
import { TeacherDay } from '@/teacher/schedule/TeacherDay';
import { ownCalendar } from './teacher-pane.helpers';
import type { TeacherPaneProps } from './TeacherPane.types';

/** Each period of the teacher's own schedule. */
export const TEACHER_PANES: Record<SchedulePeriod, (p: TeacherPaneProps) => ReactElement> = {
  day: ({ s }) => <TeacherDay s={s} />,
  week: ({ s }) => (
    <CalendarPeriod period="week" weekNote={t.teacherDash.noLessonsWeek} {...ownCalendar(s)} />
  ),
  month: ({ s }) => <CalendarPeriod period="month" {...ownCalendar(s)} />,
};
