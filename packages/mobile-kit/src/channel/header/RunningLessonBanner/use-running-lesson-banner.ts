import { runningBannerLines } from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';
import type {
  RunningLessonBannerProps,
  RunningLessonBannerView,
} from './RunningLessonBanner.types';

/** The banner's shared words (runningBannerLines) with its end in the viewer's zone and clock. */
export function useRunningLessonBanner(p: RunningLessonBannerProps): RunningLessonBannerView {
  const cycle = useClockCycle();
  const endsText = clockOf(new Date(p.lesson.ends_at), { tz: p.tz, locale, cycle });
  const lines = runningBannerLines(p.lesson, p.at, { words: t.lessonLive, endsText, name: p.name });
  return { ...lines, join: () => p.onJoin(lines.lessonId) };
}
