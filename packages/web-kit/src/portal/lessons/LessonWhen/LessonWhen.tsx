import { lessonWhenAt } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LessonWhenProps } from './LessonWhen.types';
import { useLessonWhen } from './use-lesson-when';

/**
 * The lesson's time on the family's clock, and the viewer's time under it when their clock reads
 * differently at that instant (docs/34).
 */
export function LessonWhen({ startsAt, tz }: LessonWhenProps) {
  const { clock, at, mine } = useLessonWhen({ startsAt, tz });
  return (
    <div className="grid gap-0.5">
      <p className="text-body font-semibold">{lessonWhenAt(at, { tz, ...clock })}</p>
      {mine && <p className="text-xs text-ink-3">{`${mine} ${t.schedule.viewerTime}`}</p>}
    </div>
  );
}
