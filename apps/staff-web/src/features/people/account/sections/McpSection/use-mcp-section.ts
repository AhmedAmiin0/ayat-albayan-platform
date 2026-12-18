import { useState } from 'react';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mcpRoutes } from '@ab/shared';
import { call, dateAndClock, t, useClock, viewerZone } from '@ab/web-kit';

const status = queryOptions({
  queryKey: mcpRoutes.status.key.all,
  queryFn: ({ signal }) => call({ route: mcpRoutes.status, signal }),
  retry: false,
  gcTime: 0,
});

export function useMcpSection() {
  const clock = useClock();
  const cache = useQueryClient();
  const state = useQuery(status);
  const [token, setToken] = useState('');
  const [note, setNote] = useState('');
  const change = useMutation({
    retry: false,
    mutationFn: async (action: 'issue' | 'revoke') => {
      setNote('');
      if (action === 'issue') {
        const issued = await call({ route: mcpRoutes.issue });
        // Never put the plaintext credential in the query or mutation cache.
        setToken(issued.token);
        return { expiresAt: issued.expiresAt };
      }
      await call({ route: mcpRoutes.revoke });
      setToken('');
      setNote(t.account.mcp.revoked);
      return { expiresAt: null };
    },
    onSuccess: (next) => cache.setQueryData(status.queryKey, next),
  });
  const expires = state.data?.expiresAt;
  const time =
    expires &&
    dateAndClock(new Date(expires), { ...clock, tz: viewerZone() }, { dateStyle: 'medium' });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setNote(t.account.mcp.copied);
    } catch {
      setNote(t.account.mcp.copyError);
    }
  };
  return {
    state,
    change,
    time,
    token,
    note,
    copy,
    hide: () => {
      setToken('');
      setNote('');
    },
  };
}
