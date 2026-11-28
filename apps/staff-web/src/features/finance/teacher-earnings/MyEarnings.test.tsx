import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { mockCall } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { setTeacherPages } from '@/lib/settings/teacher-pages-testing';
import { BALANCE, page, PAYMENT, SESSIONS } from './fixtures';
import { MyEarnings } from './MyEarnings';

vi.mock('@tanstack/react-router', async () => ({ Link: (await import('@/features/reporting/dashboard/link-mock')).Link }));
const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  apiFetch,
  call: (request: unknown) => mockApi.call(request),
}));
const lists = (rows: { sessions: unknown[]; payments: unknown[] }) => {
  apiFetch.mockResolvedValue(BALANCE);
  mockApi.onRead(({ path }) => page(path.includes('/sessions') ? rows.sessions : rows.payments));
};
const askedPaths = () => [
  ...apiFetch.mock.calls.map((c) => String(c[0])),
  ...mockApi.reads().map((r) => r.path),
];

/** The teacher page switches answered `on` (they default off). */
const renderPage = (on = true) =>
  render(
    <QueryClientProvider
      client={setTeacherPages(
        new QueryClient({ defaultOptions: { queries: { retry: false } } }),
        on,
      )}
    >
      <MyEarnings />
    </QueryClientProvider>,
  );

describe('MyEarnings «مستحقاتي» (teacher, read only)', () => {
  beforeEach(() => {
    apiFetch.mockReset();
    mockApi.reset();
  });

  it('asks only the /teachers/me routes (never an id) and shows earned, paid, outstanding and every lesson', async () => {
    lists({ sessions: SESSIONS, payments: [PAYMENT] });
    renderPage();
    expect(await screen.findByText(t.earnings.outstanding)).toBeTruthy();
    expect(await screen.findByText(t.earnings.statusName.partially_paid)).toBeTruthy();
    expect(await screen.findByText('دفعة أكتوبر')).toBeTruthy();
    const paths = askedPaths();
    expect(paths.length).toBeGreaterThanOrEqual(3);
    expect(paths.every((p) => p.startsWith('/teachers/me/earnings'))).toBe(true);
  });

  it('has no ticks and no pay button: a teacher cannot pay or choose lessons', async () => {
    lists({ sessions: [], payments: [] });
    renderPage();
    await screen.findByText(t.earnings.empty);
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: t.earnings.pay })).toBeNull();
  });

  it('links to the monthly statements and filters the lessons', async () => {
    lists({ sessions: SESSIONS, payments: SESSIONS });
    renderPage();
    expect((await screen.findByRole('link', { name: t.earnings.monthly })).getAttribute('href')).toBe('/teacher/payouts');
    fireEvent.click(await screen.findByRole('button', { name: t.earnings.filter.unpaid }));
    const unpaid = (p: string) => p.includes('/sessions?') && p.includes('status=unpaid');
    await vi.waitFor(() => expect(mockApi.reads().some((r) => unpaid(r.path))).toBe(true));
  });

  it('«كشوف الشهر» switched off: no link to the statements', async () => {
    lists({ sessions: [], payments: [] });
    renderPage(false);
    await screen.findByText(t.earnings.empty);
    expect(screen.queryByRole('link', { name: t.earnings.monthly })).toBeNull();
  });

  it('an account not linked to a teacher says so', async () => {
    const notLinked = new ApiError(404, { code: 'teacher_not_linked' });
    apiFetch.mockRejectedValue(notLinked);
    mockApi.onRead(() => {
      throw notLinked;
    });
    renderPage();
    expect(await screen.findByText(t.earnings.error.teacher_not_linked)).toBeTruthy();
  });
});
