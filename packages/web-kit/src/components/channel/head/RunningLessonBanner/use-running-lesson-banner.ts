import { runningLessonClock, type RunningLessonBannerProps } from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RunningLessonBannerView } from './RunningLessonBanner.types';

/** The banner's words: whose lesson, the minutes since its start, its end, the way back in. */
export function useRunningLessonBanner(p: RunningLessonBannerProps): RunningLessonBannerView {
  const clock = useClock();
  const w = t.lessonLive;
  const live = runningLessonClock(p.lesson, p.at);
  const ends = clockOf(new Date(live.endsAt), { tz: p.tz, ...clock });
  const elapsed = w.elapsed.replace('{n}', String(live.elapsedMin));
  return {
    title: p.name ? w.runningWith.replace('{name}', p.name) : w.running,
    meta: `${elapsed} · ${w.endsAt.replace('{time}', ends)}`,
    action: live.inside ? w.back : w.join,
    join: () => p.onJoin(live.lessonId),
  };
}
