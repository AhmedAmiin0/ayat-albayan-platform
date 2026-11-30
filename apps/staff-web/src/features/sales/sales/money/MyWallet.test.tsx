import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { formatDate } from '@/features/sales/leads';
import { t } from '@ab/web-kit';
import { openWallet, row } from '@/features/sales/sales/money/testing/my-wallet-kit';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.assistantPortal.wallet;
type WalletArgs = Parameters<typeof openWallet>;
const open = (rows: WalletArgs[1], over?: WalletArgs[2]) => openWallet(mockApi, rows, over);

afterEach(() => {
  mockApi.reset();
});

describe('MyWallet «العمولات» of «محفظتي»', () => {
  it('the balance per currency: owed, this month and paid; never summed across currencies', async () => {
    open([row()]);
    const egp = (
      await screen.findByText(W.due, { selector: '[data-currency="EGP"] span' })
    ).closest('[data-currency]') as HTMLElement;
    expect(egp.textContent).toContain('50');
    expect(egp.textContent).toContain('40');
    expect(document.querySelector('[data-currency="SAR"]')?.textContent).toContain('75');
    expect(screen.queryByText('125')).toBeNull();
  });

  it('an entry in two lines: «+50 ج.م» and its state, then code · student · kind · how it was paid · day', async () => {
    open([
      row(),
      row({
        id: 'c2',
        kind: 'renewal',
        share_percent: 50,
        amount: 25,
        method: 'bank',
        state: 'in_statement',
        statement_month: '2026-10-01',
      }),
    ]);
    const list = await screen.findByRole('list', { name: W.list });
    const [due, renewal] = within(list).getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(due.textContent).toContain('+50');
    expect(due.textContent).toContain(t.payouts.currency);
    expect(due.textContent).toContain(t.assistantPortal.commission.earned);
    expect(due.textContent).toContain(t.assistants.ledger.kind.first);
    expect(due.textContent).toContain(W.method.card);
    expect(renewal.textContent).toContain(W.method.bank);
    // The day sits on line 1, so line 2 fits a phone.
    expect(due.querySelector('div')?.textContent).toContain(formatDate(row().earned_at));
    expect(due.querySelector('p')?.textContent).not.toContain(formatDate(row().earned_at));
    expect(within(due).getByText('AB-1022').closest('bdi')?.getAttribute('dir')).toBe('ltr');
    expect(renewal.textContent).toContain(t.assistants.ledger.kind.renewal.replace('{n}', '50'));
    expect(renewal.textContent).toContain(W.state.in_statement.split('{month}')[0]?.trim() ?? '');
  });

  it('a voided entry: struck through with no sign, «ملغاة», and why (the system reason, or «ألغتها الإدارة»)', async () => {
    open([
      row({ state: 'voided', void_reason: 'payment_voided' }),
      row({ id: 'c2', state: 'voided', void_reason: null }),
    ]);
    const list = await screen.findByRole('list', { name: W.list });
    const [refunded, byAdmin] = within(list).getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(refunded.textContent).toContain(W.voided.payment_voided);
    expect(refunded.textContent).not.toContain('+50');
    expect(refunded.querySelector('.line-through')).toBeTruthy();
    expect(byAdmin.textContent).toContain(W.voidedByAdmin);
    expect(within(list).getAllByText(t.assistantPortal.commission.voided)).toHaveLength(2);
  });

  it('nothing yet: «لا رصيد مستحق الآن» and the empty list with its hint', async () => {
    open([], { wallet: {} });
    expect(await screen.findByText(W.none)).toBeTruthy();
    expect(await screen.findByText(W.empty)).toBeTruthy();
    expect(screen.getByText(W.emptyHint)).toBeTruthy();
  });
});
