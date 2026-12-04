import { isRunningLesson } from '@ab/shared';
import { useState } from 'react';
import { usePermissions, useNow } from '@ab/mobile-kit';
import { useJoinOpen } from '@/classroom';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { salesCancelRights } from '@/sales/sales/lesson-actions/cancel-by';
import { canChangeLesson } from '@/sales/sales/lesson-actions/lesson-actions-api';
import type { SalesLessonActionsProps } from './SalesLessonActions.types';

export function useSalesLessonActions({ lesson, onConfirmed }: SalesLessonActionsProps) {
  const can = usePermissions();
  const now = useNow();
  const joinLive = useJoinOpen(lesson) && isRunningLesson(lesson, now);
  const [cancelling, setCancelling] = useState(false);
  const { required } = useLessonStatusText();
  const reschedule = canChangeLesson(lesson, { now, can }).reschedule;
  const rights = salesCancelRights(lesson, { now, holds: can('lessons.cancel'), required });
  const cancel = rights.cancelBy.length > 0;
  const changes = reschedule || cancel;
  return {
    joinLive,
    reschedule,
    cancel,
    rights,
    setCancelling,
    /** Cancel hides confirm to avoid a mis-tap. */
    confirmed: cancelling ? undefined : onConfirmed,
    cancelOpen: changes && cancelling,
    rowShown: changes && !cancelling,
  };
}
