import type { MessageView, ThreadDetail, ThreadView } from '@ab/shared';
import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { vi } from 'vitest';
import type { MockCall } from '@ab/testing/mock-call';
import { threadQuery } from '@/features/messaging/inbox/api/thread-query';
import { detail, message, PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { draftGeneration } from '@/features/messaging/inbox/composer/lib/draft-store';
import { ownSendGeneration } from '@/features/messaging/inbox/composer/lib/own-send';
import {
  type Sent,
  useTextSend,
} from '@/features/messaging/inbox/composer/lib/use-text-send/use-text-send';
import { sentText, uid } from '@/features/messaging/inbox/testing/sent-fixture';

export const PATH = '/threads/%2B966501234567';
export const ID = 'c0000000-0000-4000-8000-0000000000a1';
const LIST = ['threads', 'list', 'page=1'];
const at = (minute: number) => `2026-11-06T08:${String(minute).padStart(2, '0')}:00Z`;
export const row = (id: string, minute: number) => message({ id: uid(id), created_at: at(minute) });
const older = (m: MessageView): ThreadDetail => ({ ...detail([m]), has_more: true });
export const SERVER = uid('s1');
export const server = sentText({ id: SERVER, body: 'وصلت', created_at: at(50) });
/** A send started now (the tab-memory generations of this moment). */
export const sending = (): Sent => ({
  ...{ phone: PHONE, text: 'وصلت', clientRequestId: ID },
  gen: { draft: draftGeneration(), own: ownSendGeneration() },
});

export function setup() {
  const defaultOptions = { queries: { retry: false }, mutations: { retry: false } };
  const client = new QueryClient({ defaultOptions });
  const pages = [40, 30, 20, 10].map((n) => older(row(`m${n}`, n)));
  pages.push(detail([row('m01', 1)]));
  client.setQueryData(threadQuery(PHONE).queryKey, { pages, pageParams: pages.map(() => null) });
  client.setQueryData(LIST, {
    items: [thread({ last_body: 'قديمة' })],
    total: 1,
    page: 1,
    pageSize: 30,
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client }, children);
  const hooks = { replyDone: vi.fn(), settled: vi.fn() };
  const hook = renderHook(
    () => {
      // The open chat: an observer that does not read on its own during the test.
      useInfiniteQuery({ ...threadQuery(PHONE), staleTime: Infinity, refetchInterval: false });
      return useTextSend(PHONE, hooks);
    },
    { wrapper },
  );
  const cached = () => client.getQueryData(threadQuery(PHONE).queryKey);
  const ids = () =>
    [...(cached()?.pages ?? [])].reverse().flatMap((p) => p.messages.map((m) => m.id));
  const listRow = () => client.getQueryData<{ items: ThreadView[] }>(LIST)?.items[0];
  return { client, hook, hooks, cached, ids, listRow };
}

export const readPaths = (api: MockCall) =>
  api
    .reads()
    .map((r): [string] => [r.path])
    .map(([p]) => p);
