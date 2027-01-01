import { portalMeetingRoutes, type PortalRunningMeeting } from '@ab/shared';
import { deviceNowMs } from '../../../core/clock';
import type { Call } from '../../../core/http';
import { routeQuery, type RouteQueryContext } from '../../../core/query';

interface RunningMeetingState {
  data: PortalRunningMeeting | undefined;
  /** When the answer arrived, on the device's clock. */
  dataUpdatedAt: number;
}

interface RunningMeetingQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<PortalRunningMeeting>;
  staleTime: number;
  refetchOnMount: boolean;
  refetchOnWindowFocus: boolean;
  refetchInterval: (query: { state: RunningMeetingState }) => number | false;
}

const SECOND_MS = 1_000;
/** While no live event can tell of a meeting that ended or moved, and after a due read failed. */
const SLOWLY_MS = 60_000;

interface RunningMeetingOptions {
  /** The chat's socket is joined, so its invite cards refresh the read. */
  live: boolean;
}

/** The server instants at which the answer becomes another one. */
const changesOf = (read: PortalRunningMeeting): number[] =>
  [read.running?.closes_at, read.next_opens_at].flatMap((at) => (at ? [Date.parse(at)] : []));

/**
 * Once, just after the meeting shown closes or another one opens, whichever comes first. Counted
 * from the answer's arrival, since the timer starts over with each update of the query.
 */
function untilNextChange({ data, dataUpdatedAt }: RunningMeetingState): number | false {
  const changes = data ? changesOf(data) : [];
  if (!data || changes.length === 0) return false;
  const wait = Math.min(...changes) - Date.parse(data.server_now) + SECOND_MS;
  const left = wait - (deviceNowMs() - dataUpdatedAt);
  return left > 0 ? left : SLOWLY_MS;
}

const sooner = (next: number | false): number =>
  next === false ? SLOWLY_MS : Math.min(next, SLOWLY_MS);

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
    const next = untilNextChange(state);
    return live ? next : sooner(next);
  },
});
