import { runningBannerLines } from '@ab/client-core';
import { clockOf } from '@ab/time';
import { useClock } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type {
  RunningLessonBannerProps,
  RunningLessonBannerView,
} from './RunningLessonBanner.types';

/** The banner's shared words (runningBannerLines) with its end in the viewer's zone and clock. */
export function useRunningLessonBanner(p: RunningLessonBannerProps): RunningLessonBannerView {
  const clock = useClock();
  const endsText = clockOf(new Date(p.lesson.ends_at), { tz: p.tz, ...clock });
  const lines = runningBannerLines(p.lesson, p.at, { words: t.lessonLive, endsText, name: p.name });
  return { ...lines, join: () => p.onJoin(lines.lessonId) };
}
