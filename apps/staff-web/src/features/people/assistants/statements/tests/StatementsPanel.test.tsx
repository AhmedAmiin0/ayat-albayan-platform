import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentMonth } from '@/features/finance/payouts/api';
import { moneyText } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';
import { ASSISTANT, STATEMENT } from '@/features/people/assistants/fixtures';
import { StatementsPanel } from '@/features/people/assistants/statements/StatementsPanel';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ALL = { write: true, approve: true };
const B = { ...ASSISTANT, id: 'a2', name: 'سارة' };

function renderPanel(rows = [STATEMENT], can = ALL) {
  mockApi.onRead(() => rows);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StatementsPanel assistants={[ASSISTANT, B]} can={can} />
    </QueryClientProvider>,
  );
}

describe('StatementsPanel (R-ASST-03)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
    mockApi.onWrite(() => STATEMENT);
  });

  it('loads the current month and shows the frozen totals one line per currency', async () => {
    renderPanel();
    const row = (await screen.findByText(t.enums.payoutStatus.draft, { selector: 'td *' })).closest(
      'tr',
    );
    if (!row) throw new Error('row missing');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: `/assistant-pay/statements?month=${currentMonth()}`,
    });
    const lines = [...row.querySelectorAll('li')].map((li) => li.firstElementChild?.textContent);
    expect(lines).toEqual([moneyText(3000, 'EGP'), moneyText(40, 'SAR')]);
    expect(row.textContent).toContain(
      `الراتب ${moneyText(0, 'SAR')} + العمولات ${moneyText(50, 'SAR')} + التسويات ${moneyText(-10, 'SAR')} = ${moneyText(40, 'SAR')}`,
    );
  });

  it('draft → «اعتماد» calls approve', async () => {
    renderPanel();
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
    renderPanel([{ ...STATEMENT, status: 'approved' }]);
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
    renderPanel([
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
});
