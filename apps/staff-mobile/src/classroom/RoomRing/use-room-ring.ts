import { t, useHolds } from '@ab/mobile-kit';
import { useTeacherChannels } from '@/student-file';
import type { RoomRingProps, RoomRingView } from './RoomRing.types';

/** The teacher's chat rows name the student; an admin reads no list and says «the student». */
export function useRoomRing({ target, studentId }: RoomRingProps): RoomRingView {
  const teacher = useHolds('self.teacher');
  const rows = useTeacherChannels(teacher && studentId !== null).data ?? [];
  const row = rows.find((r) => r.student_id === studentId);
  return {
    lessonId: target.kind === 'lesson' ? target.id : null,
    name: row?.student_name ?? t.lessonCall.mobile.theStudent,
  };
}
