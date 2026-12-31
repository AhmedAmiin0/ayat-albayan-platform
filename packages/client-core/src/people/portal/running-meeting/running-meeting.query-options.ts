import { portalMeetingRoutes, type PortalRunningMeeting } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery, type RouteQueryContext } from '../../../core/query';

interface RunningMeetingQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<PortalRunningMeeting>;
  staleTime: number;
  refetchOnMount: boolean;
  refetchOnWindowFocus: boolean;
  refetchInterval: (query: { state: { data: PortalRunningMeeting | undefined } }) => number | false;
}

const SECOND_MS = 1_000;
/** While no live event can tell of a meeting that ended, was cancelled or moved. */
const NO_EVENTS_MS = 60_000;

interface RunningMeetingOptions {
  /** The chat's socket is joined, so its invite cards refresh the read. */
  live: boolean;
}

/**
 * Once, just after the meeting shown closes or another one opens, whichever comes first: the
 * answer is another one then.
 */
function untilNextChange(read: PortalRunningMeeting | undefined): number | false {
  const changes = [read?.running?.closes_at, read?.next_opens_at].flatMap((at) =>
    at ? [Date.parse(at)] : [],
  );
  if (!read || changes.length === 0) return false;
  return Math.max(0, Math.min(...changes) - Date.parse(read.server_now)) + SECOND_MS;
}

const sooner = (next: number | false): number =>
  next === false ? NO_EVENTS_MS : Math.min(next, NO_EVENTS_MS);

/**
 * The meeting a child's chat offers. A saved invite card refreshes it over Realtime
 * (DEFAULT_CARD_KEYS), or without `live` a slow poll does; always stale, so a chat back on screen
 * reads it again and a meeting that ended while its room was open goes.
 */
export const runningMeetingQueryOptions = (
  call: Call,
  studentId: string,
  { live }: RunningMeetingOptions = { live: true },
): RunningMeetingQuery => ({
  ...routeQuery(call, portalMeetingRoutes.running, { id: studentId }),
  staleTime: 0,
  refetchOnMount: true,
  refetchOnWindowFocus: true,
  // poll: a window opens and closes by the clock alone, so no event tells it; and a closed chat or
  // one whose socket is down hears no event at all.
  refetchInterval: ({ state }) => {
    const next = untilNextChange(state.data);
    return live ? next : sooner(next);
  },
});
