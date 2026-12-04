import { useState } from 'react';
import { useIsAdmin, t } from '@ab/mobile-kit';
import { useMoveView } from '@/students/course-actions/course-actions-api';
import type { TeacherPick } from '@/students/course-actions/TeacherStep';
import type { CourseMoveSheetProps } from './CourseMoveSheet.types';
import { moveCallsFor, pickedOf, readyFlow } from './move-sheet.helpers';

export function useCourseMoveSheet({ sub, kind, onClose }: CourseMoveSheetProps) {
  const admin = useIsAdmin();
  const view = useMoveView({ ...sub, kind });
  const [teacher, setTeacher] = useState<TeacherPick | null>(null);
  const c = t.courseActions;
  const title = kind === 'teacher' ? c.teacher.title : c.times.title;
  const calls = moveCallsFor(sub.studentId, teacher);
  return {
    admin,
    view,
    title,
    setTeacher,
    target: { calls, title, override: admin, ...pickedOf(teacher) },
    flow: readyFlow(view.data, kind, teacher),
    leave: kind === 'teacher' ? () => setTeacher(null) : onClose,
  };
}
