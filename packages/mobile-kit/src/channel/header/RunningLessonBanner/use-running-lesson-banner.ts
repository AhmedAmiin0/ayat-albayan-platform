import { counted } from '@ab/core';
import { runningLessonClock, type RunningLessonClock } from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';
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
  const cycle = useClockCycle();
  const w = t.lessonLive;
  const live = runningLessonClock(p.lesson, p.at);
  const ends = clockOf(new Date(live.endsAt), { tz: p.tz, locale, cycle });
  const title = p.name ? w.runningWith.replace('{name}', p.name) : w.running;
  const tail = live.over ? w.timeUp : w.endsAt.replace('{time}', ends);
  const meta = `${counted(w.elapsed, live.elapsedMin)} · ${tail}`;
  return {
    title,
    meta,
    label: `${title}، ${meta}`,
    action: actionOf(live),
    join: () => p.onJoin(live.lessonId),
  };
}
