import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentMonth } from '@/features/finance/payouts/api';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { STATEMENT } from '@/features/people/assistants/fixtures';
import { renderPanel } from './render-panel';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

describe('StatementsPanel actions (R-ASST-03)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
    mockApi.onWrite(() => STATEMENT);
  });

  it('draft → «اعتماد» calls approve', async () => {
    renderPanel(mockApi);
    fireEvent.click(await screen.findByRole('button', { name: t.payouts.approve }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/assistant-pay/statements/st1/approve',
        body: undefined,
      }),
    );
  });

  it('approved → «دُفعت» asks for method and day, then pays with no receipt path', async () => {
    renderPanel(mockApi, [{ ...STATEMENT, status: 'approved' }]);
    fireEvent.click(await screen.findByRole('button', { name: t.payouts.markPaid }));
    fireEvent.click(await screen.findByRole('button', { name: t.finance.confirmPaid }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/assistant-pay/statements/st1/pay',
        body: expect.objectContaining({ method: 'bank', receiptPath: null, note: null }),
      }),
    );
  });

  it('approved → «إعادة فتح»; paid → «إلغاء الدفع» needs a reason', async () => {
    renderPanel(mockApi, [
      { ...STATEMENT, status: 'approved' },
      { ...STATEMENT, id: 'st2', status: 'paid', paid_at: '2026-10-02T09:00:00Z' },
    ]);
    fireEvent.click(await screen.findByRole('button', { name: t.finance.reopen }));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: t.finance.reopen }),
    );
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/assistant-pay/statements/st1/reopen',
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
        path: '/assistant-pay/statements/st2/unpay',
        body: { reason: 'دُفع مرتين' },
      }),
    );
  });

  it('the generate button builds a draft per assistant, skipping one already approved', async () => {
    renderPanel(mockApi, [{ ...STATEMENT, status: 'approved' }]);
    await screen.findByText(t.enums.payoutStatus.approved, { selector: 'td *' });
    fireEvent.click(screen.getByRole('button', { name: t.assistants.statements.regenerate }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/assistant-pay/statements',
        body: { assistantId: 'a2', month: currentMonth() },
      }),
    );
    expect(mockApi.writes()).not.toContainEqual({
      method: 'POST',
      path: '/assistant-pay/statements',
      body: expect.objectContaining({ assistantId: 'a1' }),
    });
  });
});
