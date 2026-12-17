import { runningLessonClock } from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';
import type {
  RunningLessonBannerProps,
  RunningLessonBannerView,
} from './RunningLessonBanner.types';

/** The banner's words: whose lesson, the minutes since its start, its end, the way back in. */
export function useRunningLessonBanner(p: RunningLessonBannerProps): RunningLessonBannerView {
  const cycle = useClockCycle();
  const w = t.lessonLive;
  const live = runningLessonClock(p.lesson, p.at);
  const ends = clockOf(new Date(live.endsAt), { tz: p.tz, locale, cycle });
  const title = p.name ? w.runningWith.replace('{name}', p.name) : w.running;
  const meta = `${w.elapsed.replace('{n}', String(live.elapsedMin))} · ${w.endsAt.replace('{time}', ends)}`;
  return {
    title,
    meta,
    label: `${title}، ${meta}`,
    action: live.inside ? w.back : w.join,
    join: () => p.onJoin(live.lessonId),
  };
}
