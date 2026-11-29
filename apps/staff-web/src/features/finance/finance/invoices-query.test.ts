import { invoiceRoutes } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { moneyKeys } from '@/features/finance/keys';
import { INVOICE_PAGE_SIZE, invoicesQuery } from './api';

const sent = vi.hoisted(() => ({ requests: [] as unknown[] }));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => {
    sent.requests.push(request);
    return mockApi.call(request);
  },
}));

const PAGE = { items: [], total: 0, page: 2, pageSize: INVOICE_PAGE_SIZE };

const run = async (q: Parameters<typeof invoicesQuery>[0]) => {
  await new QueryClient().query(invoicesQuery(q));
  return mockApi.reads().map((r) => r.path);
};

const params = (path: string) => [...new URLSearchParams(path.split('?')[1]).entries()].sort();

describe('invoicesQuery (R-PAY-03, R-NFR-08)', () => {
  beforeEach(() => {
    sent.requests = [];
    mockApi.reset();
    mockApi.answer('GET', '/invoices/recent', PAGE);
  });

  it('asks the recent route with a typed query, not a hand-built path', async () => {
    await run({ page: 2 });
    expect(sent.requests).toEqual([
      { route: invoiceRoutes.recent, query: { page: 2, pageSize: INVOICE_PAGE_SIZE } },
    ]);
  });

  it('sends the same params as before: page, size, range, sort, dir and filters', async () => {
    const [path = ''] = await run({
      page: 3,
      from: '2026-01-01',
      to: '2026-02-01',
      sort: { sort: 'created_at', dir: 'desc' },
      filters: { kind: 'makeup', student: 'سهيلة' },
    });
    expect(params(path)).toEqual(
      [
        ['dir', 'desc'],
        ['from', '2026-01-01'],
        ['kind', 'makeup'],
        ['page', '3'],
        ['pageSize', '25'],
        ['sort', 'created_at'],
        ['student', 'سهيلة'],
        ['to', '2026-02-01'],
      ].sort(),
    );
  });

  it('leaves asc, empty filters and a missing range out of the request', async () => {
    const [path = ''] = await run({
      page: 1,
      sort: { sort: 'created_at', dir: 'asc' },
      filters: { kind: '', student: '' },
    });
    expect(params(path)).toEqual([
      ['page', '1'],
      ['pageSize', '25'],
      ['sort', 'created_at'],
    ]);
  });

  it('rejects a query the route does not accept before it reaches the api', async () => {
    await expect(run({ page: 1, from: '2026-03-01', to: '2026-02-01' })).rejects.toThrow();
    expect(sent.requests).toEqual([]);
  });

  it('keeps its key and the previous page while the next one loads', () => {
    const q = { page: 2, from: '2026-01-01' };
    const options = invoicesQuery(q);
    expect(options.queryKey).toEqual(moneyKeys.invoices(q));
    expect(options.placeholderData).toBeDefined();
  });
});
