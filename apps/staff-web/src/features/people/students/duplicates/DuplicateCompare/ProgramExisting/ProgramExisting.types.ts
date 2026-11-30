import type { StudentProfile } from '@ab/shared';

export interface ProgramExistingProps {
  profile: StudentProfile | undefined;
  teacher: string | undefined;
}
