import type { RunningLessonView } from '@ab/client-core';
import { counted } from '@ab/core';
import { clockOf, type ClockOptions } from '@ab/time';
import { t } from '@ab/mobile-kit';

/** How long the lesson has run, when it ends, and the button's words. */
export function bannerWords(view: RunningLessonView, clock: ClockOptions) {
  const live = t.portal.app.live;
  const words = t.portal.lessonLive;
  return {
    since: view.minutes < 1 ? live.justNow : counted(live.since, view.minutes),
    ends: words.endsAt.replace('{time}', clockOf(new Date(view.endsAt), clock)),
    label: view.inside ? words.back : words.join,
  };
}
