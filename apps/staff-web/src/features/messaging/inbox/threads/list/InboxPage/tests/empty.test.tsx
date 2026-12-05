import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { InboxPage } from '@/features/messaging/inbox/threads/list/InboxPage/InboxPage';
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
  const onSearch = vi.fn();
  renderWithClient(<InboxPage search={search} onSearch={onSearch} />);
  return onSearch;
}

const empty = { items: [], total: 0, page: 1, pageSize: 30 };

afterEach(() => apiFetch.mockReset());

describe('InboxPage empty and failed list (docs/66 UX-R2-55)', () => {
  it('a filter with no match names it and clears the search, status and unread', async () => {
    routeFetch(apiFetch, [['/threads?', empty]]);
    const search: InboxSearch = { q: 'زز', f_status: 'new', unread: true, sort: 'name', page: 1 };
    const onSearch = renderInbox(search);
    expect(await screen.findByText(t.inbox.emptyFiltered)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.inbox.clearFilters }));
    expect(onSearch).toHaveBeenCalledWith({ page: 1 });
  });

  it('an unfiltered empty inbox has no clear button', async () => {
    routeFetch(apiFetch, [['/threads?', empty]]);
    renderInbox({ page: 1 });
    expect(await screen.findByText(t.inbox.empty)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.inbox.clearFilters })).toBeNull();
  });

  it('a failed load offers a retry that reads the list again', async () => {
    apiFetch.mockRejectedValue(new Error('down'));
    renderInbox({ page: 1 });
    const retry = await screen.findByRole('button', { name: t.common.retry });
    routeFetch(apiFetch, [['/threads?', empty]]);
    fireEvent.click(retry);
    expect(await screen.findByText(t.inbox.empty)).toBeTruthy();
  });
});
