import type { FamilyJoinState, PortalJoinTarget } from '@ab/shared';
import type { ClockOptions } from '@ab/time';
import { t } from '@ab/mobile-kit';
import { whenText } from '@/lessons';
import type { JoinView } from './LessonJoin.types';

type ViewOf = (target: PortalJoinTarget, clock: ClockOptions) => JoinView;

const NONE: JoinView = { url: null, note: null };

const startText = (target: PortalJoinTarget, clock: ClockOptions): string =>
  whenText(new Date(target.starts_at), clock, new Date(target.server_now));

// A sent lesson's page is already a past lesson's: an ended one adds nothing to it.
const VIEW: Record<FamilyJoinState, ViewOf> = {
  open: ({ url }) => ({ url, note: url === null ? t.portal.joinLink.noLink : null }),
  early: (target, clock) => ({
    url: null,
    note: t.portal.joinLink.early.replace('{time}', startText(target, clock)),
  }),
  ended: () => NONE,
  cancelled: () => ({ url: null, note: t.portal.cancelled }),
};

/** The start is written on the student's clock (`clock.tz` is the target's tz). */
export const joinView = (target: PortalJoinTarget | undefined, clock: ClockOptions): JoinView =>
  target ? VIEW[target.state](target, clock) : NONE;
