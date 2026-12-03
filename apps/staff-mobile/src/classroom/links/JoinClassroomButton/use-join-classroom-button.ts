import type { JoinWindow } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';
import { t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { opensAtLine } from '@/classroom/links/join-text';
import { useJoinClassroom } from '@/classroom/links/use-join-classroom';
import type { JoinClassroomButtonProps } from './JoinClassroomButton.types';

type Only = NonNullable<JoinClassroomButtonProps['only']>;

const SHOWN: Record<Only, (live: boolean) => boolean> = {
  open: (live) => live,
  waiting: (live) => !live,
};

const shownFor = (only: Only | undefined, live: boolean) => (only ? SHOWN[only](live) : true);

function joinHint(win: JoinWindow, cycle: ClockCycle, tz: string): string | null {
  const early = win.state === 'early' ? opensAtLine(win.opens_at, cycle, tz) : null;
  return early ?? (win.state === 'closed' ? t.classroom.closedHint : null);
}

/** Null when there is nothing to join, or this slot (`only`) is not the button's place now. */
export function useJoinClassroomButton({ lesson, only }: JoinClassroomButtonProps) {
  const { win, busy, error, join } = useJoinClassroom(lesson);
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const live = win?.state === 'open';
  if (!win || !shownFor(only, live)) return null;
  return { live, busy, error, join, hint: joinHint(win, cycle, tz) };
}
