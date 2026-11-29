import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { BalanceCard } from '@/features/finance/subscriptions/balance/BalanceCard';
import { balanceOf, WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { linkView } from '@/features/sales/sales/money/links/link.fixture';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  apiFetch,
  apiSend,
}));

const STUDENT = { id: 'stu-1', name: 'سهيلة', code: 'AB-0183' };
const SUB = '0b6a7c1e-1111-4a8e-9b00-000000000001';
const USED = new RegExp(t.subscriptions.usedOf.replace('{used}', '2').replace('{total}', '4'));
const label = t.paymentLinks.forPackage;

function renderCard(pkg: Partial<typeof WEEKLY>, stripe = true) {
  vi.stubEnv('VITE_FEATURE_STRIPE', '1');
  const view = balanceOf([{ ...WEEKLY, id: SUB, ...pkg }]);
  apiFetch.mockImplementation(async (path: string) =>
    path.startsWith('/stripe/feature') ? { stripe } : view,
  );
  renderWithClient(<BalanceCard student={STUDENT} />);
}

describe('BalanceCard: «رابط دفع بالبطاقة» for the unpaid package', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
    vi.unstubAllEnvs();
  });

  it('an unpaid package with nothing paid: the button posts its id and shows the link', async () => {
    renderCard({});
    apiSend.mockResolvedValue(linkView({ subscription_id: SUB }));
    fireEvent.click(await screen.findByRole('button', { name: label }));
    expect(await screen.findByRole('dialog', { name: t.paymentLinks.title })).toBeTruthy();
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/sales/payment-links',
      expect.objectContaining({
        subscriptionId: SUB,
        clientRequestId: expect.any(String),
      }),
    );
  });

  it.each([
    ['active', { status: 'active' as const }],
    ['cancelled', { status: 'cancelled' as const }],
    ['part paid', { paid: 50 }],
  ])('not offered for a %s package', async (_name, pkg) => {
    renderCard(pkg);
    await screen.findByText(USED);
    expect(screen.queryByRole('button', { name: label })).toBeNull();
  });

  it('not offered while Stripe is off', async () => {
    renderCard({}, false);
    await screen.findByText(USED);
    await vi.waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/stripe/feature'));
    await vi.waitFor(() => expect(apiFetch).toHaveBeenCalledWith('/stripe/feature'));
    expect(screen.queryByRole('button', { name: label })).toBeNull();
  });
});
