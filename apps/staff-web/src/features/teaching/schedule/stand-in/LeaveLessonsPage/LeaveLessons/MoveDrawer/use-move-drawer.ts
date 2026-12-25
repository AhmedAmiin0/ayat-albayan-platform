import { useState } from 'react';
import { t } from '@ab/web-kit';
import { rowNames } from '@/features/teaching/schedule/stand-in/decisions';
import { useReaderClock } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/use-reader-clock';
import type { MoveDrawerProps } from './MoveDrawer.types';

/** A request without an answer comes first; «another time» opens the sheet near the asked one. */
export function useMoveDrawer({ row, timeOffId, onClose, onRefused }: MoveDrawerProps) {
  const { lesson } = row;
  const { student, when } = rowNames(row, useReaderClock());
  const [near, setNear] = useState<string | null>(null);
  const answering = lesson.pending_proposal !== null && near === null;
  return {
    title: `${student}${t.common.listSeparator}${when}`,
    lesson,
    answering,
    near: near ?? lesson.starts_at,
    fromLeave: { timeOffId, onRefused: (error: unknown) => onRefused(row, error) },
    openSheet: setNear,
    onBack: lesson.pending_proposal === null ? onClose : () => setNear(null),
  };
}
