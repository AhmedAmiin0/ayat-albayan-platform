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

/**
 * The meeting a child's chat offers. A saved invite card refreshes it over Realtime
 * (DEFAULT_CARD_KEYS); always stale, so a chat back on screen reads it again and a meeting that
 * ended while its room was open goes.
 */
export const runningMeetingQueryOptions = (call: Call, studentId: string): RunningMeetingQuery => ({
  ...routeQuery(call, portalMeetingRoutes.running, { id: studentId }),
  staleTime: 0,
  refetchOnMount: true,
  refetchOnWindowFocus: true,
  // poll: a window opens and closes by the clock alone, so no event tells it.
  refetchInterval: ({ state }) => untilNextChange(state.data),
});
