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

type Issued = RouteResult<typeof mcpRoutes.issue>;
type Say = (text: string, at?: number) => void;

/** Instants compare by value: the server may spell the same one differently. */
const stamp = (iso?: string | null): number => (iso ? Date.parse(iso) : 0);

const untilExpiry = (expires?: string | null) =>
  expires ? Math.max(1000, stamp(expires) - currentServerNow().getTime() + 1000) : false;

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
    replace: { label: t.account.mcp.replace, variant: 'secondary' },
    revoke: { label: t.account.mcp.revoke, variant: 'danger-quiet' },
    issue: { label: t.account.mcp.create, variant: 'primary' },
  }) as const;
type Kind = keyof ReturnType<typeof looks>;

/** A token on screen can only be revoked; once it is hidden, a new one can replace it. */
function actionKinds(state: QueryStatus, active: boolean, shown: boolean): readonly Kind[] {
  if (state !== 'success') return state === 'error' ? ['retry'] : [];
  const held: readonly Kind[] = shown ? ['revoke'] : ['replace', 'revoke'];
  return active ? held : ['issue'];
}

/** The plaintext shows only while it belongs to the credential the server reports. */
const shownToken = (secret: Issued | null, expires?: string | null) =>
  secret !== null && stamp(secret.expiresAt) === stamp(expires) ? secret.token : '';

/** The server no longer reports the token this page issued, and its end has passed. */
const lapsed = (secret: Issued | null, expires?: string | null) =>
  secret !== null &&
  stamp(secret.expiresAt) !== stamp(expires) &&
  currentServerNow().getTime() >= stamp(secret.expiresAt);

function useTokenDisplay(token: string, expires: string | null | undefined) {
  const clock = useClock();
  // A note belongs to the credential it was written for and hides once that one is gone.
  const [note, setNote] = useState({ text: '', at: 0 });
  const say: Say = (text, at = stamp(expires)) => setNote({ text, at });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      say(t.account.mcp.copied);
    } catch {
      say(t.account.mcp.copyError);
    }
  };
  const time =
    expires &&
    dateAndClock(new Date(expires), { ...clock, tz: viewerZone() }, { dateStyle: 'medium' });
  const active = time ? t.account.mcp.active.replace('{time}', time) : '';
  return { note: note.at === stamp(expires) ? note.text : '', say, copy, active };
}

function useMcpChange(keep: (issued: Issued | null) => void, say: Say) {
  const cache = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async (action: 'issue' | 'revoke') => {
      say('');
      if (action === 'issue') {
        const issued = await call({ route: mcpRoutes.issue });
        // Never put the plaintext credential in the query or mutation cache.
        keep(issued);
        return { expiresAt: issued.expiresAt };
      }
      await call({ route: mcpRoutes.revoke });
      keep(null);
      say(t.account.mcp.revoked, 0);
      return { expiresAt: null };
    },
    onSuccess: (next) => {
      cache.setQueryData(status.queryKey, next);
    },
  });
}

export function useMcpSection() {
  const state = useQuery(status);
  const expires = state.data?.expiresAt;
  const [secret, setSecret] = useState<Issued | null>(null);
  const token = shownToken(secret, expires);
  const { note, say, copy, active } = useTokenDisplay(token, expires);
  const change = useMcpChange(setSecret, say);
  const hide = () => {
    setSecret(null);
    say('');
  };
  const runs = {
    retry: () => void state.refetch(),
    replace: () => change.mutate('issue'),
    revoke: () => change.mutate('revoke'),
    issue: () => change.mutate('issue'),
  };
  const kinds = actionKinds(state.status, Boolean(expires), token !== '');
  const actions = kinds.map((kind) => ({ kind, ...looks()[kind], run: runs[kind] }));
  return {
    state,
    change,
    actions,
    busy: change.isPending || state.isFetching,
    hint: kinds.includes('replace') ? t.account.mcp.replaceHint : '',
    expired: lapsed(secret, expires),
    active,
    token,
    note,
    copy,
    hide,
  };
}
