import { leadListItem } from '@ab/shared/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { clearAllFilters, closeFilters, openFilters } from '@/test/open-filters';
import { LeadsInbox } from './LeadsInbox';
import type { LeadSearch } from './types';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const ROW = leadListItem({
  id: 'l1',
  phone_e164: '+966501234567',
  name: 'أم سهيلة',
  source: 'facebook_ad',
  status: 'new',
  last_inbound_at: null,
  last_outbound_at: null,
  created_at: '2026-09-28T10:00:00+00:00',
});
const SARA = { id: '22222222-2222-4222-8222-222222222222', name: 'سارة', open_leads: 0 };
const chipName = (label: string, value: string) =>
  t.table.removeFilter.replace(
    '{filter}',
    t.table.activeFilter.replace('{label}', label).replace('{value}', value),
  );

function renderInbox(search: LeadSearch, total = 7) {
  mockApi.answer('GET', '/leads/status-counts', []);
  mockApi.onRead(({ path }) =>
    Promise.resolve(
      path.startsWith('/sales/people') ? [SARA] : { items: [ROW], total, page: 1, pageSize: 25 },
    ),
  );
  const onSearch = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LeadsInbox search={search} onSearch={onSearch} />
    </QueryClientProvider>,
  );
  return onSearch;
}

afterEach(() => mockApi.reset('read'));

describe('LeadsInbox on the shared filter toolbar', () => {
  it('one search box, «تصفية» and the visible order: the filters stay in the panel', async () => {
    renderInbox({ page: 1 });
    await screen.findByText('أم سهيلة');
    expect(
      screen.getByRole('searchbox', { name: t.common.search }).getAttribute('placeholder'),
    ).toBe(t.leads.searchPlaceholder);
    expect(screen.queryByRole('combobox', { name: t.leads.source })).toBeNull();
    expect(screen.getByRole('combobox', { name: t.leads.sortBy })).toBeTruthy();
    const panel = openFilters();
    expect(panel.querySelectorAll('select')).toHaveLength(2);
    for (const name of [t.leads.source, t.sales.assign.label]) {
      expect(panel.querySelector('select')).not.toBeNull();
      expect(screen.getByRole('combobox', { name })).toBeTruthy();
    }
  });

  it("set source and assignee are chips with the salesperson's name; the order is no chip", async () => {
    const onSearch = renderInbox({
      page: 2,
      status: 'new',
      source: 'referral',
      assignee: SARA.id,
      sort: 'name',
    });
    await screen.findByRole('button', { name: chipName(t.sales.assign.label, SARA.name) });
    const button = screen.getByRole('button', { name: new RegExp(`^${t.table.filter}`) });
    expect(button.textContent).toContain('2');
    expect(
      screen.queryByRole('button', { name: chipName(t.leads.sortBy, t.leads.sort.name) }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: chipName(t.leads.source, t.enums.leadSource.referral) }),
    );
    expect(onSearch).toHaveBeenLastCalledWith({
      page: 1,
      status: 'new',
      assignee: SARA.id,
      sort: 'name',
    });
  });

  it('«مسح الكل» drops the filters but keeps the status tab, the search text and the order', async () => {
    const onSearch = renderInbox({
      page: 2,
      status: 'new',
      q: 'سهيلة',
      source: 'referral',
      assignee: 'none',
      sort: 'name',
    });
    await screen.findByRole('button', {
      name: chipName(t.sales.assign.label, t.sales.assign.none),
    });
    clearAllFilters();
    expect(onSearch).toHaveBeenLastCalledWith({ page: 1, status: 'new', q: 'سهيلة', sort: 'name' });
  });

  it("the panel's primary button names the leads the filters leave", async () => {
    renderInbox({ page: 1, source: 'referral' }, 12);
    await screen.findByText('أم سهيلة');
    openFilters();
    expect(
      await screen.findByRole('button', { name: t.table.showResultsCount.replace('{n}', '12') }),
    ).toBeTruthy();
    closeFilters();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
