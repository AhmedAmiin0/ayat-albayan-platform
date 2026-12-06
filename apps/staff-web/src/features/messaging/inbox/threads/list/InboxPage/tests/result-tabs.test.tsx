import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { InboxPage } from '@/features/messaging/inbox/threads/list/InboxPage/InboxPage';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { byPath, mockCall } from '@ab/testing/mock-call';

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

function renderInbox(search: InboxSearch) {
  routeFetch(apiFetch, [
    ['/threads/search', { items: [], next_cursor: null }],
    ['/threads?', { items: [thread()], total: 45, page: 1, pageSize: 30 }],
  ]);
  renderWithClient(<InboxPage search={search} onSearch={vi.fn()} />);
}

const pager = () => screen.queryByRole('navigation', { name: t.common.pages });

afterEach(() => apiFetch.mockReset());

describe('InboxPage search tabs (docs/66 UX-R2-53)', () => {
  it('the chats tab keeps the Pager under the chats', async () => {
    renderInbox({ q: 'اسلام', page: 1 });
    expect(await screen.findByRole('tab', { name: new RegExp(t.inbox.messageSearch.chats) }))
      .toBeTruthy();
    expect(pager()).toBeTruthy();
  });

  it('«في نص الرسائل» has no chats Pager', async () => {
    renderInbox({ q: 'اسلام', tab: 'messages', page: 1 });
    expect(await screen.findByRole('tabpanel')).toBeTruthy();
    expect(pager()).toBeNull();
  });

  it('a short search has no tabs and keeps the Pager', async () => {
    renderInbox({ q: 'اب', page: 1 });
    expect(await screen.findByRole('navigation', { name: t.common.pages })).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();
  });
});
