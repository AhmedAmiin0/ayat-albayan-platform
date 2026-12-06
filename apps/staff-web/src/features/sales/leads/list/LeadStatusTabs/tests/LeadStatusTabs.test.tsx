import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { LeadStatusTabs } from '@/features/sales/leads/list/LeadStatusTabs';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));

const PATH = '/leads/status-counts';

function renderTabs(filters = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LeadStatusTabs value={undefined} filters={filters} onChange={vi.fn()} />
    </QueryClientProvider>,
  );
}

const tab = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });

afterEach(() => mockApi.reset());

describe('LeadStatusTabs counts (docs/65 UX-10)', () => {
  it('shows each status count and the total beside «All»', async () => {
    mockApi.answer('GET', PATH, [
      { status: 'new', n: 3 },
      { status: 'lost', n: 1 },
    ]);
    renderTabs({ source: 'referral' });
    expect(await within(tab(t.enums.leadStatus.new)).findByText('3')).toBeTruthy();
    expect(within(tab(t.enums.leadStatus.contacted)).getByText('0')).toBeTruthy();
    expect(within(tab(t.leads.filterAll)).getByText('4')).toBeTruthy();
    expect(mockApi.reads()).toContainEqual(
      expect.objectContaining({ path: `${PATH}?source=referral` }),
    );
  });

  it('keeps the tabs without counts when the counts fail', async () => {
    mockApi.answer('GET', PATH, [{ status: 'gone', n: 1 }]);
    renderTabs();
    await vi.waitFor(() => expect(mockApi.reads().length).toBe(1));
    expect(tab(t.enums.leadStatus.new).textContent).toBe(t.enums.leadStatus.new);
  });
});
