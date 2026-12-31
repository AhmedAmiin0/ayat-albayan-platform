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

/** Once, just after the meeting shown closes: another one may be next today. */
const untilClosed = (read: PortalRunningMeeting | undefined): number | false =>
  read?.running
    ? Math.max(0, Date.parse(read.running.closes_at) - Date.parse(read.server_now)) + SECOND_MS
    : false;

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
  // poll: a window closes by the clock alone, so no event tells it.
  refetchInterval: ({ state }) => untilClosed(state.data),
});
