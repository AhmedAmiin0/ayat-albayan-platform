import { withReadDeadline, type AlertTarget } from '@ab/client-core';
import type { PortalWayIn } from '@ab/shared';
import { queryClient } from '@ab/mobile-kit';
import { cachedLesson, freshLesson } from '@/portal';
import { joinWay, roomHref, roomsInAppNow } from '@/room';
import { childHref } from './child-href';

type Live = Extract<AlertTarget, { screen: 'live' }>;

/** How long a tap may wait for the lesson's way in. */
export const LIVE_READ_MS = 4_000;

async function wayInOf(live: Live): Promise<PortalWayIn> {
  const cached = cachedLesson(queryClient, live);
  if (cached) return cached.way_in;
  const read = withReadDeadline(() => freshLesson(queryClient, live), undefined, {
    timeoutMs: LIVE_READ_MS,
  });
  const lesson = await read.catch(() => undefined);
  return lesson?.way_in ?? 'none';
}

const ourRoom = async (live: Live): Promise<boolean> =>
  (await roomsInAppNow()) && joinWay(await wayInOf(live), true) === 'room';

/**
 * Where a started lesson opens: our room (direct) only for a lesson held in it while rooms are in
 * the app. A lesson held elsewhere, unknown or not read in time opens the child's page, whose card
 * has its real way in.
 */
export const liveHref = async (live: Live): Promise<string> =>
  (await ourRoom(live)) ? roomHref({ ...live, direct: true }) : childHref(live.studentId);
