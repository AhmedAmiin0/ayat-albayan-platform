import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PAYOUT } from '@/features/finance/subscriptions/money-fixture';
import { t } from '@ab/web-kit';
import { signedIn } from '@/test/signed-in';
import { payoutsTabSearch, payoutsTabSearchOf } from '@/features/finance/payouts/list/PayoutsPage';
import { mockApi, renderPage } from './payouts-page.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

describe('PayoutsPage tabs: the month statements and the dues to date (docs/66 UX-R2-31)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('the page title comes before the tabs and nothing renders above it', async () => {
    renderPage();
    const tabs = await screen.findByRole('tablist');
    const title = screen.getByText(t.payouts.title);
    expect(title.compareDocumentPosition(tabs) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('region', { name: t.finance.duesTitle })).toBeNull();
  });

  it('the month tab holds the month picker, the actions and the table', async () => {
    renderPage();
    expect(await screen.findByRole('table')).toBeTruthy();
    expect(screen.getByLabelText(t.payouts.month)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.payouts.exportCsv })).toBeTruthy();
    expect(
      screen.getByRole('tab', { name: t.payouts.tabs.month }).getAttribute('aria-selected'),
    ).toBe('true');
  });

  it('without exports.read neither CSV is offered; the picker and generate stay', async () => {
    renderPage([PAYOUT], 'month', signedIn('payouts.write'));
    expect(await screen.findByRole('button', { name: t.payouts.regenerate })).toBeTruthy();
    expect(screen.getByLabelText(t.payouts.month)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.payouts.exportCsv })).toBeNull();
    expect(screen.queryByRole('button', { name: t.finance.ledgerCsv })).toBeNull();
  });

  it('the dues tab shows only the dues, with no month controls', async () => {
    renderPage([PAYOUT], 'dues');
    expect(await screen.findByRole('region', { name: t.finance.duesTitle })).toBeTruthy();
    expect(screen.queryByLabelText(t.payouts.month)).toBeNull();
    expect(screen.queryByRole('button', { name: t.payouts.generate })).toBeNull();
  });

  it('a tab press goes to the route', async () => {
    const { onTab } = renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.payouts.tabs.dues }));
    expect(onTab).toHaveBeenCalledWith('dues');
  });

  it('?tab= keeps a known tab, drops an unknown one and leaves the default out', () => {
    expect(payoutsTabSearch.parse({ tab: 'dues' })).toEqual({ tab: 'dues' });
    expect(payoutsTabSearch.parse({ tab: 'x' })).toEqual({ tab: undefined });
    expect(payoutsTabSearchOf('month')).toEqual({ tab: undefined });
    expect(payoutsTabSearchOf('dues')).toEqual({ tab: 'dues' });
  });

  it('the pay action is an imperative, unlike the paid chip', () => {
    expect(t.payouts.markPaid).toBe('سجّل الدفع');
    expect(t.payouts.markPaid).not.toBe(t.enums.payoutStatus.paid);
    expect(t.earnings.mineTitle).toBe('مستحقاتي');
  });
});
