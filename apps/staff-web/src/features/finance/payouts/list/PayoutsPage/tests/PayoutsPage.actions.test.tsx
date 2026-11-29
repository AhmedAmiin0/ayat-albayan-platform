import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { t } from '@ab/web-kit';
import { mockApi, renderPage } from './payouts-page.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

describe('PayoutsPage (R-PAY-02, R-TCH-04, E3)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('draft → approve; approved → «دُفعت» asks to confirm with method and date, then pays', async () => {
    renderPage([
      PAYOUT,
      { ...PAYOUT, id: 'po-2', teacher: { id: 't2', display_name_ar: 'سارة' }, status: 'approved' },
    ]);
    mockApi.onWrite(() => PAYOUT);
    fireEvent.click(await screen.findByRole('button', { name: t.payouts.approve }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/payouts/po-1/approve',
        body: undefined,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: t.payouts.markPaid }));
    expect(mockApi.writes()).not.toContainEqual({
      method: 'POST',
      path: '/payouts/po-2/pay',
      body: expect.anything(),
    });
    fireEvent.click(await screen.findByRole('button', { name: t.finance.confirmPaid }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/payouts/po-2/pay',
        body: expect.objectContaining({ method: 'bank', receiptPath: null }),
      }),
    );
  });

  it('approved → «إعادة فتح» after a confirm; paid → «إلغاء الدفع» needs a reason', async () => {
    const paid = {
      ...PAYOUT,
      id: 'po-3',
      status: 'paid' as const,
      paid_at: '2026-10-02T09:00:00Z',
    };
    renderPage([{ ...PAYOUT, id: 'po-2', status: 'approved' }, paid]);
    mockApi.onWrite(() => PAYOUT);
    fireEvent.click(await screen.findByRole('button', { name: t.finance.reopen }));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: t.finance.reopen }),
    );
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/payouts/po-2/reopen',
        body: undefined,
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: t.finance.unpay }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: t.finance.unpay }));
    expect(await within(dialog).findByText(t.finance.reasonRequired)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(t.finance.reason), {
      target: { value: 'دُفع مرتين' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.finance.unpay }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/payouts/po-3/unpay',
        body: { reason: 'دُفع مرتين' },
      }),
    );
  });

  it('generate lists the teachers skipped for a missing rate', async () => {
    renderPage([]);
    expect(await screen.findByText(t.payouts.empty)).toBeTruthy();
    mockApi.onWrite(() => ({
      month: '2026-09',
      payouts: [],
      missing_rates: [{ teacher_id: 't1', display_name_ar: 'أبرار', durations: [45, 60] }],
    }));
    fireEvent.click(screen.getByRole('button', { name: t.payouts.generate }));
    // One sentence per teacher, every duration in it, and the way to the teacher's file.
    const link = await screen.findByRole('link', { name: t.payouts.setRate });
    expect(link.getAttribute('href')).toBe('/admin/teachers/t1');
    expect(link.parentElement?.textContent).toContain(
      'سعر حلقة الـ45 والـ60 دقيقة غير مسجل لـأبرار',
    );
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/payouts/2026-09/generate',
      body: undefined,
    });
  });
});
