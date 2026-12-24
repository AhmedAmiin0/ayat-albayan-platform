import type { Permission } from '@ab/catalog';
import type { StaffTree } from '@ab/client-core';
import type { CrmPipelineSource } from '@ab/settings';
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { CrmContactPanel } from '@/features/messaging/inbox/threads/crm/CrmContactPanel';
import { ADMIN_KEYS, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

const ID = 'c1000000-0000-4000-8000-000000000001';
const PHONE = '+966500006510';
const D = t.crm.pipeline.deals;
const DEAL = {
  deal_id: 'd3000000-0000-4000-8000-000000000001',
  pipeline: { id: 'd1000000-0000-4000-8000-000000000001', name: 'مسار الباقات' },
  stage: { id: 'd2000000-0000-4000-8000-000000000002', name: 'عرض السعر' },
  title: 'باقة الأخوين',
  owner: { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' },
};
const DEALS_KEYS: Permission[] = [...ADMIN_KEYS, 'pipeline.read', 'contacts.read'];

interface Show {
  role?: StaffTree;
  keys?: Permission[];
  on?: boolean;
  source?: CrmPipelineSource;
  items?: unknown[];
}

function show({ role = 'admin', keys = DEALS_KEYS, on = true, source = 'custom', items }: Show) {
  mockApi.answer('GET', `/crm/inbox/conversations/${ID}`, {
    conversation_id: ID,
    status: 'open',
    assignee: null,
    snoozed_until: null,
    viewers: [],
    lead_owner: null,
  });
  mockApi.answer('GET', `/crm/inbox/conversations/${ID}/notes`, { items: [] });
  mockApi.answer('GET', '/crm/pipeline/deals', {
    items: items ?? [DEAL],
    server_now: '2026-12-30T08:00:00.000Z',
  });
  const opened = { thread: PHONE, id: ID, serverNow: '2026-12-30T08:00:00.000Z' };
  renderCrm(<CrmContactPanel phone={PHONE} lessons={[]} />, {
    role,
    keys,
    scope: { opened },
    pipeline: { on, source },
  });
}

const dealReads = () => mockApi.reads().filter((r) => r.path.startsWith('/crm/pipeline'));
const panel = () => screen.findByRole('complementary');

afterEach(() => mockApi.reset());

describe('«الصفقات» in the contact panel', () => {
  it('a title hidden for its number reads as a hidden title', async () => {
    show({ items: [{ ...DEAL, title: null }] });
    const block = await within(await panel()).findByRole('region', { name: D.block });
    expect(within(block).getByText(D.hiddenTitle)).toBeTruthy();
  });

  it('admin on custom pipelines: title, stage, owner and the link to its pipeline', async () => {
    show({});
    const block = await within(await panel()).findByRole('region', { name: D.block });
    expect(within(block).getByText(DEAL.title)).toBeTruthy();
    expect(within(block).getByText(/عرض السعر/)).toBeTruthy();
    expect(within(block).getByText(/هند/).textContent).toContain('\u2068هند\u2069');
    const link = within(block).getByRole('link', { name: D.open });
    expect(link.getAttribute('href')).toBe(
      `/admin/pipeline?pipeline=${DEAL.pipeline.id}&stage=${DEAL.stage.id}&owner=all`,
    );
    expect(dealReads()[0]?.path).toBe(`/crm/pipeline/deals?conversation=${ID}`);
  });

  it('sales open the pipeline in their own tree', async () => {
    show({ role: 'sales' });
    const link = await screen.findByRole('link', { name: D.open });
    expect(link.getAttribute('href')).toContain('/sales/pipeline?');
  });

  it('no deals: says so', async () => {
    show({ items: [] });
    expect(await screen.findByText(D.none)).toBeTruthy();
  });

  it.each([
    ['lead statuses', { source: 'lead_status' as const }],
    ['the section off', { on: false }],
    ['no contacts.read', { keys: [...ADMIN_KEYS, 'pipeline.read' as const] }],
    ['no pipeline.read', { keys: [...ADMIN_KEYS, 'contacts.read' as const] }],
    ['teacher mode', { role: 'teacher' as const, keys: ['inbox.read' as const] }],
  ])('%s: no block and no deal request', async (_name, patch) => {
    show(patch);
    await panel();
    await waitFor(() => expect(mockApi.reads().length).toBeGreaterThan(0));
    expect(screen.queryByRole('region', { name: D.block })).toBeNull();
    expect(dealReads()).toEqual([]);
  });
});
