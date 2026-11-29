import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { currentMonth } from '@/features/finance/payouts/api';
import { moneyText } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { STATEMENT } from '@/features/people/assistants/fixtures';
import { renderPanel } from './render-panel';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

describe('StatementsPanel (R-ASST-03)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
    mockApi.onWrite(() => STATEMENT);
  });

  it('loads the current month and shows the frozen totals one line per currency', async () => {
    renderPanel(mockApi);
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

  it('«التفاصيل» lists the salary, the commission with its student and the adjustment reason', async () => {
    renderPanel(mockApi);
    fireEvent.click(await screen.findByRole('button', { name: t.assistants.statements.details }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(t.assistants.statements.lineSalary)).toBeTruthy();
    expect(within(dialog).getByText(/عمولة سهيلة/)).toBeTruthy();
    expect(within(dialog).getByText('تسوية: خصم تجريبي')).toBeTruthy();
  });

  it('without write or approve permission the row offers only the details', async () => {
    renderPanel(mockApi, [STATEMENT], { write: false, approve: false });
    await screen.findByText(t.enums.payoutStatus.draft, { selector: 'td *' });
    expect(screen.queryByRole('button', { name: t.payouts.approve })).toBeNull();
    expect(screen.queryByRole('button', { name: t.assistants.statements.generate })).toBeNull();
    expect(screen.getByRole('button', { name: t.assistants.statements.details })).toBeTruthy();
  });

  it('a writer without the approve permission can pay but not reopen or un-pay (the API refuses both)', async () => {
    renderPanel(
      mockApi,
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
    renderPanel(mockApi, []);
    expect(await screen.findByText(t.assistants.statements.empty)).toBeTruthy();
  });
});
