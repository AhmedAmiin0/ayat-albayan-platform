import { useId } from 'react';
import type { LessonActionsProps, LessonActionsView } from './LessonActions.types';

/** Closed once the lesson started; then both buttons point at the reason beside them. */
export function useLessonActions({ closedReason }: LessonActionsProps): LessonActionsView {
  const reasonId = useId();
  const closed = Boolean(closedReason);
  return { closed, describedBy: closed ? reasonId : undefined, reasonId };
}
