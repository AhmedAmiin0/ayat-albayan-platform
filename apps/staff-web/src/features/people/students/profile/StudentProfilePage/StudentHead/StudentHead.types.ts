import type { StudentProfile } from '@ab/shared';

export interface StudentHeadProps {
  student: StudentProfile;
  onEditGuardian: () => void;
}
