import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { mockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { meQuery, publicConfigQuery, type Me } from '@ab/web-kit';
import { useDealsBlock } from './use-deals-block';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const seen = vi.hoisted(() => ({ chat: 'c1' as string | null, mode: 'sales' }));
vi.mock('@/features/messaging/inbox/threads/crm/use-crm-chat', () => ({
  useCrmChat: () => ({ id: seen.chat }),
}));
vi.mock('@/features/messaging/inbox/shared/mode', () => ({ useInboxMode: () => seen.mode }));

const ref = (id: string) => ({ id, name: id });
const deal = { deal_id: 'd1', title: 'باقة', owner: null, pipeline: ref('p1'), stage: ref('s1') };

function draw() {
  const client = new QueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  const me: Me = {
    ...{ id: 'a1000000-0000-4000-8000-000000000001', email: null, role: 'sales' },
    permissions: ['pipeline.read', 'contacts.read'],
  };
  client.setQueryData(meQuery.queryKey, me);
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    ...{ crm_pipeline_enabled: true, crm_pipeline_source: 'custom', custom: {} },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useDealsBlock({ phone: '+966500000001' }), { wrapper }).result;
}

beforeEach(() => {
  mockApi.reset();
  Object.assign(seen, { chat: 'c1', mode: 'sales' });
});

it("the chat's deals lead to the board of the viewer's own pages", async () => {
  mockApi.onRead(() => ({ items: [deal] }));
  const block = draw();
  await waitFor(() => expect(block.current.rows).toHaveLength(1));
  expect(block.current.rows[0]?.link.to).toBe('/sales/pipeline');
  expect(block.current.none).toBe(false);
});

it('a chat without deals says so', async () => {
  mockApi.onRead(() => ({ items: [] }));
  const block = draw();
  await waitFor(() => expect(block.current.none).toBe(true));
});

it.each([
  ['a teacher', { mode: 'teacher' }],
  ['a chat that is not known yet', { chat: null }],
])('%s is shown no deals and asks for none', (_who, patch) => {
  Object.assign(seen, patch);
  const block = draw();
  expect(block.current).toMatchObject({ shown: false, rows: [], none: false });
  expect(mockApi.requests()).toEqual([]);
});
