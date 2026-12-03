import type { Teacher } from '@ab/shared';
import type { TeacherTab } from '@/features/people/teachers/detail/TeacherDetailPage/teacher-tab.schemas';

export interface TeacherTabPanelProps {
  teacher: Teacher;
  tab: TeacherTab;
}
