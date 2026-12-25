import { useState } from 'react';
import { studentNames } from '@/features/teaching/schedule/lesson/lessons';
import type { MoveDrawerProps } from './MoveDrawer.types';

/** A request without an answer comes first; «another time» opens the sheet near the asked one. */
export function useMoveDrawer({ row, timeOffId, onClose, onRefused }: MoveDrawerProps) {
  const { lesson } = row;
  const [near, setNear] = useState<string | null>(null);
  const answering = lesson.pending_proposal !== null && near === null;
  return {
    title: studentNames(lesson),
    lesson,
    answering,
    near: near ?? lesson.starts_at,
    fromLeave: { timeOffId, onRefused: (error: unknown) => onRefused(row, error) },
    openSheet: setNear,
    onBack: lesson.pending_proposal === null ? onClose : () => setNear(null),
  };
}
