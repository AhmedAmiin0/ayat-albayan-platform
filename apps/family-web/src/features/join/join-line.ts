import { familyJoinStateSchema, lessonWhenAt, type PortalJoinTarget } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import { z } from 'zod';
import { t } from '@ab/web-kit';

/** The line when there is no way in to offer; `{time}` is the start (the early line only). */
const LINE = z.record(familyJoinStateSchema, z.string()).readonly().decode({
  early: t.portal.joinLink.early,
  open: t.portal.joinLink.noLink,
  ended: t.portal.closed,
  cancelled: t.portal.cancelled,
});

/** Why a join target offers no link, its start on the student's clock. */
export function joinLine(target: PortalJoinTarget, clock: Omit<ClockOptions, 'tz'>): string {
  const time = lessonWhenAt(new Date(target.starts_at), { ...clock, tz: target.tz });
  return LINE[target.state].replace('{time}', time);
}
