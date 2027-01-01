import { staffPresenceCall, staffPresenceKey } from '@ab/client-core';
import { queryOptions } from '@tanstack/react-query';
import { call } from '@ab/web-kit';

const MINUTE_MS = 60_000;

/** Admin only (docs/33). */
export const staffPresenceQuery = queryOptions({
  queryKey: staffPresenceKey,
  queryFn: staffPresenceCall(call),
  refetchInterval: MINUTE_MS,
});
