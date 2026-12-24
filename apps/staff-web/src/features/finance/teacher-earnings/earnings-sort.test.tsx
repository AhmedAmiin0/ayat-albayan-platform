import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { findFilters, openFilters } from '@/test/open-filters';
import { page, PAYMENT, SESSIONS } from './fixtures';
import { PaymentsHistory } from './payments/PaymentsHistory';
import { SessionsPanel } from './SessionsPanel';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const readPaths = () => mockApi.reads().map((r) => r.path);
const listed = (path: string) => () => expect(readPaths()).toContain(path);
const listedLike = (pattern: RegExp) => () =>
  expect(readPaths().some((p) => pattern.test(p))).toBe(true);

const by = (col: string) => t.table.filterBy.replace('{col}', col);
const show = (node: ReactNode) =>
  render(<QueryClientProvider client={signedIn('earnings.write')}>{node}</QueryClientProvider>);

describe('teacher earnings tables: server sort + filters (R-NFR-08)', () => {
  beforeEach(() => mockApi.reset());

  it('sessions: a header click sorts on the API (asc, then desc), the status control still filters', async () => {
    mockApi.onRead(() => page(SESSIONS));
    show(<SessionsPanel scope={{ kind: 'mine' }} />);
    fireEvent.click(await screen.findByRole('button', { name: t.earnings.amount }));
    await vi.waitFor(listed('/teachers/me/earnings/sessions?sort=amount&page=1&pageSize=20'));
    fireEvent.click(screen.getByRole('button', { name: t.earnings.amount }));
    await vi.waitFor(listedLike(/sort=amount&dir=desc&page=1/));
    fireEvent.click(screen.getByRole('button', { name: t.earnings.filter.unpaid }));
    await vi.waitFor(listedLike(/sort=amount&dir=desc.*status=unpaid/));
  });

  it('payments: sort by amount; filter standing ones and by method', async () => {
    mockApi.onRead(() => page([PAYMENT]));
    show(<PaymentsHistory scope={{ kind: 'admin', teacherId: 't1' }} />);
    fireEvent.click(await screen.findByRole('button', { name: t.earnings.amount }));
    await vi.waitFor(listed('/teacher-earnings/t1/payments?sort=amount&page=1&pageSize=20'));
    openFilters();
    fireEvent.change(screen.getByRole('combobox', { name: by(t.finance.voidedColumn) }), { target: { value: 'false' } });
    await vi.waitFor(listedLike(/sort=amount&voided=false&page=1/));
    fireEvent.change(screen.getByRole('combobox', { name: by(t.payments.method) }), { target: { value: 'cash' } });
    await vi.waitFor(listedLike(/voided=false&method=cash/));
  });

  it('payments: a filter that matches nothing keeps the filter row', async () => {
    mockApi.onRead(() => (mockApi.reads().length === 1 ? page([PAYMENT]) : page([])));
    show(<PaymentsHistory scope={{ kind: 'mine' }} />);
    await findFilters();
    fireEvent.change(screen.getByRole('combobox', { name: by(t.payments.method) }), { target: { value: 'cash' } });
    expect(await screen.findByText(t.earnings.noPayments)).toBeTruthy();
    expect(screen.getByRole('combobox', { name: by(t.payments.method) })).toBeTruthy();
  });
});
