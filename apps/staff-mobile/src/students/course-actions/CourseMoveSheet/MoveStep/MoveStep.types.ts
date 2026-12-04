import type { useMoveView } from '@/students/course-actions/course-actions-api';
import type { TeacherPick } from '@/students/course-actions/TeacherStep';

export interface MoveStepProps {
  view: ReturnType<typeof useMoveView>;
  studentId: string;
  onPick: (pick: TeacherPick) => void;
}
