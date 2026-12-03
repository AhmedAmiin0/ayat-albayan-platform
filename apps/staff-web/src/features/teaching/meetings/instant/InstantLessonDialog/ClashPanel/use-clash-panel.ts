import { useClock, useViewerTz } from '@ab/web-kit';
import { conflictText } from '@/features/teaching/schedule';
import type { ClashPanelProps } from './ClashPanel.types';

export function useClashPanel({ conflicts }: ClashPanelProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  return {
    lines: conflicts.map((c) => ({
      key: `${c.kind}-${c.startsAt}-${c.lessonId ?? ''}`,
      text: conflictText(c, clock),
    })),
  };
}
