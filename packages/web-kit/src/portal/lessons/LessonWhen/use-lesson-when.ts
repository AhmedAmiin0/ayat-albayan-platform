import { lessonWhenAt } from '@ab/shared';
import { sameClockAt } from '@ab/time';
import { useClock } from '@ab/web-kit/lib/clock';
import { useViewerTz } from '@ab/web-kit/lib/viewer-tz';
import type { LessonWhenProps } from './LessonWhen.types';

export function useLessonWhen({ startsAt, tz }: Pick<LessonWhenProps, 'startsAt' | 'tz'>) {
  const clock = useClock();
  const viewer = useViewerTz();
  const at = new Date(startsAt);
  const mine = sameClockAt(at, { a: tz, b: viewer })
    ? null
    : lessonWhenAt(at, { tz: viewer, ...clock });
  return { clock, at, mine };
}
