import { t, type TabOption } from '@ab/web-kit';
import type { StudentTab } from './student-tab.schemas';

export const STUDENT_TABS_ID = 'student-file';

const tabOf = (value: StudentTab): TabOption<StudentTab> => ({
  value,
  label: t.students.tabs[value],
});

/** The chat tab is there only for staff who may watch the student channel. */
export const studentTabs = (canMonitor: boolean): TabOption<StudentTab>[] =>
  (
    ['course', 'payments', 'recordings', 'data', 'family', 'chat', 'activity'] as const
  )
    .filter((tab) => canMonitor || tab !== 'chat')
    .map(tabOf);

/** A tab this viewer cannot see falls back to the course tab. */
export const shownTab = (tab: StudentTab, tabs: TabOption<StudentTab>[]): StudentTab =>
  tabs.some((option) => option.value === tab) ? tab : 'course';

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const studentTabSearchOf = (tab: StudentTab) => ({
  tab: tab === 'course' ? undefined : tab,
});
