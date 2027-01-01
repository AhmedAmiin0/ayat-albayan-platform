import { isStudent, useMushafStatus } from '@ab/client-core/mushaf';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import type { StudentToolsProps } from './StudentTools.types';

/** Only while the teacher allows it: marking mistakes stays the teacher's. */
export function useStudentTools({ room }: StudentToolsProps) {
  const status = useMushafStatus(room.mushaf);
  const shown = isStudent(room.mushaf.me.role) && status.canPoint;
  return { shown, hint: roomWords(room).studentHint };
}
