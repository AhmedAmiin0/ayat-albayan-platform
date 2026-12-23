import { deviceNowMs } from '../../../core/clock';
import type { Call } from '../../../core/http';
import { callReads } from './calls-api';
import type { ActiveCallsInput, ActivePoll, CallListInput, CallQueries } from './calls-api.types';
import { callsKeys } from './calls.keys';

// Everything but /calls/config answers 404 while calls are off, so every other query runs only once
// the config says `enabled`. Plain TanStack Query options (no React here); each app spreads them
// into useQuery.

/** While a call of mine is live the screen follows it closely; a slower poll catches rings. */
export const ACTIVE_POLL_MS = 3_000;
export const LIVE_POLL_MS = 1_500;
/**
 * With the wa_calls channel subscribed a ring arrives as an event; this net only catches an event
 * the server dropped, well inside a ring's 45 s.
 */
export const CALLS_SAFETY_MS = 30_000;
const CONFIG_STALE_MS = 60_000;

const ACTIVE_EVERY = {
  live: LIVE_POLL_MS,
  idle: ACTIVE_POLL_MS,
  subscribed: CALLS_SAFETY_MS,
} as const;
const LOG_EVERY = { polled: 10_000, subscribed: 60_000 } as const;

const pollsActive = (input: ActiveCallsInput): boolean => input.enabled && input.polling !== false;

const activePace = (input: ActiveCallsInput): keyof typeof ACTIVE_EVERY => {
  if (input.live) return 'live';
  return input.subscribed === true ? 'subscribed' : 'idle';
};

const activeEvery = (input: ActiveCallsInput): number | false =>
  pollsActive(input) && ACTIVE_EVERY[activePace(input)];

const logEvery = (input: CallListInput): number | false =>
  input.enabled && LOG_EVERY[input.subscribed === true ? 'subscribed' : 'polled'];

/** One chat's last 50 calls, or the newest 100 of the whole log. */
const listQuery = (phone: string | null) => (phone ? { phone, limit: 50 } : { limit: 100 });

/** The config, the active calls, a chat's calls (or the whole log) and a number's permission. */
export function callQueries(call: Call): CallQueries {
  const reads = callReads(call);
  return {
    callConfigQuery: {
      queryKey: callsKeys.config,
      queryFn: reads.config,
      staleTime: CONFIG_STALE_MS,
      retry: false,
    },
    activeCallsQuery: (input) => ({
      queryKey: callsKeys.active,
      // poll: a ring must show while realtime is unreachable (docs/28 §9).
      queryFn: async (): Promise<ActivePoll> => {
        const startedAt = deviceNowMs();
        return { startedAt, rows: await reads.active() };
      },
      enabled: input.enabled,
      refetchInterval: activeEvery(input),
      retry: false,
    }),
    /** One chat's calls (merged into its messages), or the whole calls log when `phone` is null. */
    callListQuery: (input) => ({
      queryKey: callsKeys.list(input.phone),
      queryFn: () => reads.list(listQuery(input.phone)),
      enabled: input.enabled,
      refetchInterval: logEvery(input),
      retry: false,
    }),
    callPermissionQuery: (phone) => ({
      queryKey: callsKeys.permission(phone),
      queryFn: () => reads.permission(phone),
      staleTime: 0,
      retry: false,
    }),
  };
}
