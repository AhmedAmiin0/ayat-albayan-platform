import { Card, StatusChip, t } from '@ab/web-kit';
import { LessonWayIn } from '@/features/children/ChatLessonBar/LessonWayIn';
import type { Props } from './RunningBanner.types';
import { useRunningBanner } from './use-running-banner';

/** The live lesson: how long it has run and when it ends, and the way (back) in. */
export function RunningBanner({ view, tz }: Props) {
  const { since, ends, label } = useRunningBanner({ view, tz });
  return (
    <Card asChild className="grid gap-3 p-4">
      <section aria-label={t.portal.now}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusChip tone="ok" glyph="fill" label={t.portal.now} />
          <p className="text-sm text-ink-2">
            <span role="timer">{since}</span>
            {t.common.listSeparator}
            {ends}
          </p>
        </div>
        <LessonWayIn lessonId={view.lessonId} label={label} />
      </section>
    </Card>
  );
}
