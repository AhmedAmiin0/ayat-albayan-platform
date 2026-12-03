import type { StudentProfile } from '@ab/shared';
import type { StudentTab } from '@/features/people/students/profile/StudentProfilePage/student-tab.schemas';

export interface StudentTabPanelProps {
  student: StudentProfile;
  tab: StudentTab;
  canWrite: boolean;
}
