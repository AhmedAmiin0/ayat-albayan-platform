import { isStudent, useMushafStatus } from '@ab/client-core/mushaf';
import type { StudentToolsProps } from './StudentTools.types';

/** Only while the teacher allows it: marking mistakes stays the teacher's. */
export function useStudentTools({ room }: StudentToolsProps) {
  const status = useMushafStatus(room.mushaf);
  return { shown: isStudent(room.mushaf.me.role) && status.canPoint };
}
