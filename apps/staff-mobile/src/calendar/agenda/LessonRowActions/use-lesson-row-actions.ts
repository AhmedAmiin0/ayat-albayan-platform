import type { LessonEvent } from '@ab/schedule';
import { useState } from 'react';
import { useJoinOpen } from '@/classroom';
import { studentNames } from '@/today';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import type { LessonRowActionsProps } from './LessonRowActions.types';
import { canDo, confirmVariant } from './row-actions.helpers';

export function useLessonRowActions({ lesson, action, onEditTime }: LessonRowActionsProps) {
  const [cancelling, setCancelling] = useState(false);
  const can = (e: LessonEvent) => canDo(lesson, e);
  const joinOpen = useJoinOpen(lesson);
  // Confirm exists only while lesson_confirmation_required is on.
  const { required } = useLessonStatusText();
  return {
    busy: action.busyId === lesson.id,
    error: action.errorFor(lesson.id),
    who: studentNames(lesson),
    confirmable: required && can('confirm'),
    variant: confirmVariant(lesson, joinOpen),
    cancelForm: cancelling && can('cancel_by_admin'),
    editTime: lesson.time_edit_mode ? onEditTime : undefined,
    canReschedule: can('reschedule'),
    canCancel: can('cancel_by_admin'),
    startCancel: () => setCancelling(true),
    closeCancel: () => setCancelling(false),
  };
}
