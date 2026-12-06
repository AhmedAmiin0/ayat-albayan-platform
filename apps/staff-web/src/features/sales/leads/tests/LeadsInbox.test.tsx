import { leadListItem } from '@ab/shared/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LeadsInbox } from '@/features/sales/leads/LeadsInbox';
import type { LeadSearch } from '@/features/sales/leads/types';
import type { LeadListItem } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    search,
    children,
    ...rest
  }: {
    to: string;
    search: Record<string, string>;
    children: ReactNode;
  }) => (
    <a href={`${to}?${new URLSearchParams(search)}`} {...rest}>
      {children}
    </a>
  ),
}));

const ROW = leadListItem({
  id: 'l1',
  phone_e164: '+966501234567',
  name: 'أم سهيلة',
  source: 'facebook_ad',
  status: 'interested_no_slot',
  last_inbound_at: '2026-10-01T10:00:00+00:00',
  last_outbound_at: null,
  created_at: '2026-09-28T10:00:00+00:00',
});

function renderInbox(
  search: LeadSearch = { page: 1 },
  opts: { total?: number; items?: LeadListItem[] } = {},
) {
  const items = opts.items ?? [ROW];
  mockApi.onRead(() => ({
    items,
    total: opts.total ?? items.length,
    page: search.page,
    pageSize: 25,
  }));
  const onSearch = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LeadsInbox search={search} onSearch={onSearch} />
    </QueryClientProvider>,
  );
  return { onSearch };
}

afterEach(() => mockApi.reset('read'));

describe('LeadsInbox (R-LEAD-01, R-LEAD-02)', () => {
  it('lists leads under the cartouche with avatar, LTR phone, source and status chip', async () => {
    renderInbox({ status: 'interested_no_slot', page: 1 });
    expect(await screen.findByText('أم سهيلة')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: t.leads.title })).toBeTruthy();
    const row = within(screen.getByRole('listitem'));
    expect(row.getByText('+966 50 123 4567').getAttribute('dir')).toBe('ltr'); // grouped, display only
    expect(row.getByText(t.enums.leadSource.facebook_ad)).toBeTruthy();
    expect(row.getByText('أ')).toBeTruthy(); // the one initials rule (avatarInitials): the first word's letter
    const chip = row.getByText(t.enums.leadStatus.interested_no_slot).closest('[data-tone]');
    expect(chip?.getAttribute('data-tone')).toBe('neutral');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/leads?page=1&pageSize=25&status=interested_no_slot',
    });
  });

  it('a new lead is the admin’s turn: saffron chip with a hollow nuqta', async () => {
    renderInbox({ page: 1 }, { items: [{ ...ROW, status: 'new' }] });
    await screen.findByText('أم سهيلة');
    const chip = within(screen.getByRole('listitem'))
      .getByText(t.enums.leadStatus.new)
      .closest('[data-tone]');
    expect(chip?.getAttribute('data-tone')).toBe('act');
    expect(chip?.querySelector('[data-glyph]')?.getAttribute('data-glyph')).toBe('hollow');
  });

  it('status fihris resets to page 1, keeps the other filters; "all" clears the status', async () => {
    const { onSearch } = renderInbox({ status: 'lost', source: 'referral', page: 3 });
    await screen.findByText('أم سهيلة');
    expect(screen.getByRole('tablist').getAttribute('aria-orientation')).toBe('vertical');
    fireEvent.click(screen.getByRole('tab', { name: t.enums.leadStatus.no_reply }));
    expect(onSearch).toHaveBeenLastCalledWith({ status: 'no_reply', source: 'referral', page: 1 });
    fireEvent.click(screen.getByRole('tab', { name: t.leads.filterAll }));
    expect(onSearch).toHaveBeenLastCalledWith({ source: 'referral', page: 1 });
  });

  it('«حجز حلقة تجريبية» opens the wizard with the lead, its phone and name (R-LEAD-06)', async () => {
    renderInbox(
      { page: 1 },
      { items: [ROW, { ...ROW, id: 'l2', name: 'أم جود', status: 'converted' }] },
    );
    const book = await screen.findByRole('link', {
      name: t.booking.trialFor.replace('{name}', 'أم سهيلة'),
    });
    expect(book.getAttribute('href')).toBe(
      '/admin/book?leadId=l1&phone=%2B966501234567&name=%D8%A3%D9%85+%D8%B3%D9%87%D9%8A%D9%84%D8%A9',
    );
    expect(
      screen.queryByRole('link', { name: t.booking.trialFor.replace('{name}', 'أم جود') }),
    ).toBeNull();
  });
  it('the row time follows the order and sits apart from the name and source (docs/65 UX-10)', async () => {
    renderInbox({ page: 1 });
    await screen.findByText('أم سهيلة');
    const time = screen.getByRole('listitem').querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe(ROW.last_inbound_at);
    expect(time?.textContent.startsWith(`${t.leads.rowTime.message}: `)).toBe(true);
    const source = screen.getByText(t.enums.leadSource.facebook_ad);
    expect(source.parentElement).not.toBe(screen.getByText('أم سهيلة').parentElement);
    expect(source.parentElement?.firstElementChild).toBe(source);
  });

  it('sorted by when added, the row shows the added date', async () => {
    renderInbox({ page: 1, sort: 'created_at', dir: 'desc' });
    const time = (await screen.findByText('أم سهيلة')).closest('li')?.querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe(ROW.created_at);
    expect(time?.textContent.startsWith(`${t.leads.rowTime.added}: `)).toBe(true);
  });
});
