import { t, type TabOption } from '@ab/web-kit';
import type { TeacherTab } from './teacher-tab.schemas';

export const TEACHER_TABS_ID = 'teacher-file';

export const teacherTabs = (): TabOption<TeacherTab>[] => [
  { value: 'data', label: t.teachers.tabData },
  { value: 'availability', label: t.availability.title },
  { value: 'timeoff', label: t.availability.timeOff },
  { value: 'students', label: t.teachers.tabStudents },
  { value: 'activity', label: t.activity.profileTitle },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const teacherTabSearchOf = (tab: TeacherTab) => ({
  tab: tab === 'availability' ? undefined : tab,
});
