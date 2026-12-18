import { aConversationRow } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { InboxPage } from '@/features/messaging/inbox/threads/list/InboxPage/InboxPage';
import { ADMIN_KEYS, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const TODAY = thread({ display_name: 'أم سلمى' });
const ROW = aConversationRow().named('أم يوسف').build();
const W = t.crm.inbox;

function routes() {
  routeFetch(apiFetch, [
    ['/threads?', { items: [TODAY], total: 1, page: 1, pageSize: 30 }],
    [
      '/crm/inbox/conversations',
      { items: [ROW], next_cursor: null, server_now: ROW.last_message_at },
    ],
    [
      '/crm/inbox/team',
      { people: [], unassigned: 0, oldest_unanswered_at: null, server_now: ROW.last_message_at },
    ],
  ]);
}

const crmReads = () => mockApi.requests().filter((r) => r.path.startsWith('/crm/'));

afterEach(() => {
  apiFetch.mockReset();
  mockApi.reset();
  mockApi.onRead(byPath((path: string) => apiFetch(path)));
});

describe('InboxPage with crm_inbox_enabled', () => {
  it("off (the default): today's list exactly, no tabs and not one crm request", async () => {
    routes();
    renderWithClient(<InboxPage search={{ page: 1 }} onSearch={vi.fn()} />);
    expect(await screen.findByText('أم سلمى')).toBeTruthy();
    expect(screen.queryByRole('tablist', { name: W.actions.assignTitle })).toBeNull();
    expect(crmReads()).toEqual([]);
  });

  it('off for a signed-in admin too: the switch alone decides', async () => {
    routes();
    renderCrm(<InboxPage search={{ page: 1 }} onSearch={vi.fn()} />, {
      role: 'admin',
      keys: ADMIN_KEYS,
      on: false,
    });
    expect(await screen.findByText('أم سلمى')).toBeTruthy();
    expect(crmReads()).toEqual([]);
  });

  it('on: the tabs replace the list, read from the gated route', async () => {
    routes();
    renderCrm(<InboxPage search={{ page: 1 }} onSearch={vi.fn()} />, {
      role: 'admin',
      keys: ADMIN_KEYS,
    });
    expect(await screen.findByRole('tab', { name: W.tabs.unassigned })).toBeTruthy();
    expect(await screen.findByText('أم يوسف')).toBeTruthy();
    await waitFor(() =>
      expect(crmReads().map((r) => r.path)).toContainEqual(expect.stringContaining('tab=all')),
    );
  });

  it('previewing unmounts the open chat, so today\'s thread read (a read mark) is not asked again', async () => {
    routes();
    renderCrm(<InboxPage search={{ page: 1, phone: TODAY.phone_e164 }} onSearch={vi.fn()} />, {
      role: 'admin',
      keys: ADMIN_KEYS,
    });
    const views = await screen.findByRole('group', { name: W.preview.label });
    const threadReads = () =>
      mockApi.reads().filter((r) => r.path.startsWith('/threads/%2B')).length;
    fireEvent.click(within(views).getByRole('button', { name: W.screen.roles.teacher }));
    const before = threadReads();
    expect(await screen.findAllByText(/معاينة كما يراها المعلم/)).toHaveLength(2);
    expect(screen.queryByRole('log')).toBeNull();
    await new Promise((r) => setTimeout(r, 50));
    expect(threadReads()).toBe(before);
    expect(mockApi.writes()).toEqual([]);
  });
});
