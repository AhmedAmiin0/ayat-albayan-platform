import { counted } from '@ab/core';
import { clockOf } from '@ab/time';
import { t, useClock } from '@ab/web-kit';
import type { Props } from './RunningBanner.types';

const L = t.portal.lessonLive;
const LIVE = t.portal.app.live;

export function useRunningBanner({ view, tz }: Props) {
  const clock = { ...useClock(), tz };
  const since = view.minutes < 1 ? LIVE.justNow : counted(LIVE.since, view.minutes);
  return {
    since,
    ends: L.endsAt.replace('{time}', clockOf(new Date(view.endsAt), clock)),
    label: view.inside ? L.back : L.join,
  };
}
