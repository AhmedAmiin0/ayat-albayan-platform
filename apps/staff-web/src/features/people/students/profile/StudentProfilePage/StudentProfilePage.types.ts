import type { StudentTab } from './student-tab.schemas';

export interface StudentProfilePageProps {
  studentId: string;
  tab: StudentTab;
  onTab: (tab: StudentTab) => void;
}
