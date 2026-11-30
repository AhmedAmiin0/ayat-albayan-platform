import { lessonClock, lessonClockText } from '@ab/client-core';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import type { LessonCountdownProps } from './LessonCountdown.types';
import { TONE } from './lesson-countdown.helpers';

/** A timer, not a live region, so it is never read out every second. */
export function LessonCountdown({ lesson, now }: LessonCountdownProps) {
  const clock = lessonClock(lesson, now);
  if (!clock) return null;
  return (
    <p
      role="timer"
      className={cn(
        'justify-self-start rounded-sm px-2 py-1 text-sm font-semibold tabular-nums',
        TONE[clock.kind],
      )}
    >
      {lessonClockText(clock, t.portal)}
    </p>
  );
}
