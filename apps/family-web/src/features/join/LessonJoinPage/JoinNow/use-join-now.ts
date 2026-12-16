import { familyJoinStateSchema, lessonWhenAt } from '@ab/shared';
import { z } from 'zod';
import { t, useClock } from '@ab/web-kit';
import type { Props } from './JoinNow.types';

/** The line when there is no way in to offer; `{time}` is the start (the early line only). */
const LINE = z.record(familyJoinStateSchema, z.string()).readonly().decode({
  early: t.portal.joinLink.early,
  open: t.portal.joinLink.noLink,
  ended: t.portal.closed,
  cancelled: t.portal.cancelled,
});

/** The server sends `url` only while the window is open (rule 22: it decides, not this clock). */
export function useJoinNow({ target }: Props) {
  const clock = useClock();
  const time = lessonWhenAt(new Date(target.starts_at), { tz: target.tz, ...clock });
  return { href: target.url, line: LINE[target.state].replace('{time}', time) };
}
