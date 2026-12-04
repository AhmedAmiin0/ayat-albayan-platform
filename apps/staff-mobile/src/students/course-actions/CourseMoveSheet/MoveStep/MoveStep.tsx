import { courseMoveErrorCode } from '@ab/client-core';
import { t, ErrorLine } from '@ab/mobile-kit';
import { SheetLines } from '@/students/course-actions/SheetLines';
import { TeacherStep } from '@/students/course-actions/TeacherStep';
import type { MoveStepProps } from './MoveStep.types';

export function MoveStep({ view, studentId, onPick }: MoveStepProps) {
  const errors = t.courseActions.errors;
  if (view.isError) return <ErrorLine message={errors[courseMoveErrorCode(view.error)]} />;
  if (!view.data) return <SheetLines lines={[t.common.loading]} />;
  const currentId = view.data.course.teacherId;
  return <TeacherStep studentId={studentId} currentId={currentId} onPick={onPick} />;
}
