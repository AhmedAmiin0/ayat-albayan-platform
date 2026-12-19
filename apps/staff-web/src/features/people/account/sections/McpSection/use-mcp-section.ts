import { useState } from 'react';
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryStatus,
} from '@tanstack/react-query';
import { currentServerNow } from '@ab/client-core';
import type { RouteResult } from '@ab/core';
import { mcpRoutes } from '@ab/shared';
import { call, dateAndClock, t, useClock, viewerZone } from '@ab/web-kit';

const untilExpiry = (expires?: string | null) =>
  expires ? Math.max(1000, Date.parse(expires) - currentServerNow().getTime() + 1000) : false;

const status = queryOptions({
  queryKey: mcpRoutes.status.key.all,
  queryFn: ({ signal }) => call({ route: mcpRoutes.status, signal }),
  retry: false,
  gcTime: 0,
  // poll: the server sends no event when a credential expires; one read just after it does.
  // A failed read keeps the old expiry, so it waits for Retry instead of reading every second.
  refetchInterval: (query) =>
    query.state.status === 'error' ? false : untilExpiry(query.state.data?.expiresAt),
});

const looks = () =>
  ({
    retry: { label: t.account.retry, variant: 'secondary' },
    revoke: { label: t.account.mcp.revoke, variant: 'danger-quiet' },
    issue: { label: t.account.mcp.create, variant: 'primary' },
  }) as const;

function actionKind(state: QueryStatus, active: boolean) {
  if (state !== 'success') return state === 'error' ? 'retry' : null;
  return active ? 'revoke' : 'issue';
}

/** The plaintext shows only while it belongs to the credential the server reports. */
function shownToken(secret: RouteResult<typeof mcpRoutes.issue> | null, expires?: string | null) {
  const current = secret !== null && Date.parse(secret.expiresAt) === Date.parse(expires ?? '');
  return current ? secret.token : '';
}

function useTokenDisplay(token: string, expires: string | null | undefined) {
  const clock = useClock();
  const [note, setNote] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setNote(t.account.mcp.copied);
    } catch {
      setNote(t.account.mcp.copyError);
    }
  };
  const time =
    expires &&
    dateAndClock(new Date(expires), { ...clock, tz: viewerZone() }, { dateStyle: 'medium' });
  const active = time ? t.account.mcp.active.replace('{time}', time) : '';
  return { note, setNote, copy, active };
}

export function useMcpSection() {
  const cache = useQueryClient();
  const state = useQuery(status);
  const expires = state.data?.expiresAt;
  const [secret, setSecret] = useState<RouteResult<typeof mcpRoutes.issue> | null>(null);
  const token = shownToken(secret, expires);
  const { note, setNote, copy, active } = useTokenDisplay(token, expires);
  const change = useMutation({
    retry: false,
    mutationFn: async (action: 'issue' | 'revoke') => {
      setNote('');
      if (action === 'issue') {
        const issued = await call({ route: mcpRoutes.issue });
        // Never put the plaintext credential in the query or mutation cache.
        setSecret(issued);
        return { expiresAt: issued.expiresAt };
      }
      await call({ route: mcpRoutes.revoke });
      setSecret(null);
      setNote(t.account.mcp.revoked);
      return { expiresAt: null };
    },
    onSuccess: (next) => {
      cache.setQueryData(status.queryKey, next);
    },
  });
  const hide = () => {
    setSecret(null);
    setNote('');
  };
  const runs = {
    retry: () => void state.refetch(),
    revoke: () => change.mutate('revoke'),
    issue: () => change.mutate('issue'),
  };
  const kind = actionKind(state.status, Boolean(expires));
  const action = kind && { ...looks()[kind], run: runs[kind] };
  return { state, change, action, active, token, note, copy, hide };
}
