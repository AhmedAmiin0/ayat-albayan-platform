import type { TeacherTab } from './teacher-tab.schemas';

export interface TeacherDetailPageProps {
  teacherId: string;
  tab: TeacherTab;
  onTab: (tab: TeacherTab) => void;
}
