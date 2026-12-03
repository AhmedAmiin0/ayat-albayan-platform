import type { SalesScheduleLesson } from '@ab/shared';
import { useState } from 'react';
import { useHolds, usePermissions, useNow } from '@ab/mobile-kit';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import type { SalesLessonSheetProps } from './SalesLessonSheet.types';
import { isReadOnly, sheetRights } from './sheet-rights';

const withStatus = (lesson: SalesScheduleLesson | null, confirmed: boolean) =>
  lesson && confirmed ? { ...lesson, status: 'confirmed' as const } : lesson;

export function useSalesLessonSheet({ lesson, onClose }: SalesLessonSheetProps) {
  const now = useNow();
  const can = usePermissions();
  const holdsConfirm = useHolds('lessons.confirm');
  const { required } = useLessonStatusText();
  const [moving, setMoving] = useState<SalesScheduleLesson | null>(null);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);
  const justConfirmed = lesson?.id === confirmedId;
  const shown = withStatus(lesson, justConfirmed);
  const rights = sheetRights(shown, { now, can, holdsConfirm, required });
  return {
    now,
    shown,
    justConfirmed,
    readOnly: isReadOnly(rights, justConfirmed),
    confirmable: rights.confirmable,
    moving,
    setMoving,
    setConfirmedId,
    closeMove: () => setMoving(null),
    moved: () => {
      setMoving(null);
      onClose();
    },
  };
}
