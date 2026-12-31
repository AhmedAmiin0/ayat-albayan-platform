import { portalMeetingRoutes, type PortalRunningMeeting } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery, type RouteQueryContext } from '../../../core/query';

interface RunningMeetingQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<PortalRunningMeeting>;
  staleTime: number;
  refetchOnMount: boolean;
  refetchOnWindowFocus: boolean;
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
});
