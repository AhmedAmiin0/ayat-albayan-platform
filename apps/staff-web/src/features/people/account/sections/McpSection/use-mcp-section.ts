import { useEffect, useState } from 'react';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { currentServerNow } from '@ab/client-core';
import { mcpRoutes } from '@ab/shared';
import { call, dateAndClock, t, useClock, viewerZone } from '@ab/web-kit';

const status = queryOptions({
  queryKey: mcpRoutes.status.key.all,
  queryFn: ({ signal }) => call({ route: mcpRoutes.status, signal }),
  retry: false,
  gcTime: 0,
});

function useTokenDisplay(token: string, expires: string | null | undefined) {
  const clock = useClock();
  const cache = useQueryClient();
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!expires) return;
    const delay = Date.parse(expires) - currentServerNow().getTime();
    const timeout = setTimeout(() => {
      void cache.invalidateQueries({ queryKey: status.queryKey });
    }, Math.max(1000, delay + 1000));
    return () => clearTimeout(timeout);
  }, [expires, cache]);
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
  return { note, setNote, copy, time };
}

function actionFor(statusCode: 'error' | 'pending' | 'success', active: boolean) {
  if (statusCode === 'pending') return null;
  if (statusCode === 'error') return { label: t.account.retry, variant: 'secondary', kind: 'retry' } as const;
  if (active) return { label: t.account.mcp.revoke, variant: 'danger-quiet', kind: 'revoke' } as const;
  return { label: t.account.mcp.create, variant: 'primary', kind: 'issue' } as const;
}

export function useMcpSection() {
  const cache = useQueryClient();
  const state = useQuery(status);
  const expires = state.data?.expiresAt;
  const [secret, setSecret] = useState<{ token: string; expiresAt: string } | null>(null);
  const same = secret && expires && Date.parse(secret.expiresAt) === Date.parse(expires);
  const token = same ? secret.token : '';
  const { note, setNote, copy, time } = useTokenDisplay(token, expires);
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
  const next = actionFor(state.status, Boolean(expires));
  const run = () => {
    if (!next) return;
    if (next.kind === 'retry') return void state.refetch();
    change.mutate(next.kind);
  };
  const action = next && { ...next, run };
  return { state, change, action, time, token, note, copy, hide };
}
