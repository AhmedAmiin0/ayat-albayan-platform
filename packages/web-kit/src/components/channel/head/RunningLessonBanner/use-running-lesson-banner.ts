import { counted } from '@ab/core';
import { runningLessonClock, type RunningLessonClock } from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type {
  RunningLessonBannerProps,
  RunningLessonBannerView,
} from './RunningLessonBanner.types';

const actionOf = (live: RunningLessonClock): string | null => {
  if (live.over) return null;
  return live.inside ? t.lessonLive.back : t.lessonLive.join;
};

/**
 * The banner's words: whose lesson, the minutes since its start, its end, the way back in. Past
 * ends_at the server takes no join, so the time-up line shows and no button.
 */
export function useRunningLessonBanner(p: RunningLessonBannerProps): RunningLessonBannerView {
  const clock = useClock();
  const w = t.lessonLive;
  const live = runningLessonClock(p.lesson, p.at);
  const ends = clockOf(new Date(live.endsAt), { tz: p.tz, ...clock });
  const tail = live.over ? w.timeUp : w.endsAt.replace('{time}', ends);
  return {
    title: p.name ? w.runningWith.replace('{name}', p.name) : w.running,
    meta: `${counted(w.elapsed, live.elapsedMin)} · ${tail}`,
    action: actionOf(live),
    join: () => p.onJoin(live.lessonId),
  };
}
