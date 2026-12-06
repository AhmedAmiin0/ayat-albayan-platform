import { routeForm } from '@ab/client-core';
import { teacherLessonRoutes, type TeacherCancelRequest } from '@ab/schedule';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { useTeacherCancel } from '@/features/teaching/teacher/lessons/use-teacher-cancel';
import type { TeacherCancelDialogProps } from './TeacherCancelDialog.types';

/** Each refusal reads as before: lesson_started says so, anything else offers a retry. */
function cancelMessages() {
  const w = t.teacherBoard;
  return {
    required: w.reasonRequired,
    lesson_started: w.lessonStarted,
    error: w.actionFailed,
    noAnswer: w.actionFailed,
    savedUnread: w.actionFailed,
  };
}

/** One lesson with a required reason, on her own route; the toast, then the dialog closes. */
export function useTeacherCancelDialog({ lessonId, onDone, onClose }: TeacherCancelDialogProps) {
  const cancel = useTeacherCancel(lessonId);
  const send = async (body: TeacherCancelRequest) => {
    await cancel.mutateAsync(body);
    onDone(t.teacherBoard.cancelledOk);
    onClose();
  };
  const form = useAppForm(
    routeForm({ route: teacherLessonRoutes.cancel, defaultValues: { reason: '' }, send }),
  );
  return { form, formId: useId(), messages: cancelMessages() };
}
