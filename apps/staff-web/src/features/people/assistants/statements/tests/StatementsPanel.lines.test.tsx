import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentMonth } from '@/features/finance/payouts/api';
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

  it('«التفاصيل» lists the salary, the commission with its student and the adjustment reason', async () => {
    renderPanel();
    fireEvent.click(await screen.findByRole('button', { name: t.assistants.statements.details }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(t.assistants.statements.lineSalary)).toBeTruthy();
    expect(within(dialog).getByText(/عمولة سهيلة/)).toBeTruthy();
    expect(within(dialog).getByText('تسوية: خصم تجريبي')).toBeTruthy();
  });

  it('the generate button builds a draft per assistant, skipping one already approved', async () => {
    renderPanel([{ ...STATEMENT, status: 'approved' }]);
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

  it('without write or approve permission the row offers only the details', async () => {
    renderPanel([STATEMENT], { write: false, approve: false });
    await screen.findByText(t.enums.payoutStatus.draft, { selector: 'td *' });
    expect(screen.queryByRole('button', { name: t.payouts.approve })).toBeNull();
    expect(screen.queryByRole('button', { name: t.assistants.statements.generate })).toBeNull();
    expect(screen.getByRole('button', { name: t.assistants.statements.details })).toBeTruthy();
  });

  it('a writer without the approve permission can pay but not reopen or un-pay (the API refuses both)', async () => {
    renderPanel(
      [
        { ...STATEMENT, status: 'approved' },
        { ...STATEMENT, id: 'st2', status: 'paid', paid_at: '2026-10-02T09:00:00Z' },
      ],
      { write: true, approve: false },
    );
    expect(await screen.findByRole('button', { name: t.payouts.markPaid })).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.finance.reopen })).toBeNull();
    expect(screen.queryByRole('button', { name: t.finance.unpay })).toBeNull();
  });

  it('a month without statements says so', async () => {
    renderPanel([]);
    expect(await screen.findByText(t.assistants.statements.empty)).toBeTruthy();
  });
});
