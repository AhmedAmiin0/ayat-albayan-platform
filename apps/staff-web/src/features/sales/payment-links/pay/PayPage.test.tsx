import type { PublicPaymentLink } from '@ab/shared';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { PayPage } from './PayPage';

const call = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({ ...(await orig<object>()), call }));

const P = t.paymentLinks.pay;
const LINK: PublicPaymentLink = {
  status: 'open',
  first_name: 'أم سهيلة',
  amount: 261,
  currency: 'SAR',
  package: '8',
  lessons: 8,
  sandbox: true,
};

const show = (link: Partial<PublicPaymentLink>, back = {}) => {
  call.mockResolvedValue({ ...LINK, ...link });
  renderWithClient(<PayPage token="tok_1" back={back} />);
};

describe('/pay/:token «الدفع» (public, no login)', () => {
  afterEach(() => call.mockReset());

  it('an open link: the greeting, amount, lessons, the test notice and «ادفع الآن» to the API checkout', async () => {
    show({});
    expect(await screen.findByText(P.greeting.replace('{name}', 'أم سهيلة'))).toBeTruthy();
    expect(call).toHaveBeenCalledWith({
      path: '/pay/tok_1',
      headers: { Accept: 'application/json' },
    });
    expect(screen.getByRole('heading', { level: 1, name: P.title })).toBeTruthy();
    expect(
      screen.getByText(P.amount.replace('{amount}', '261').replace('{currency}', 'ر.س')),
    ).toBeTruthy();
    expect(screen.getByText(t.paymentLinks.lessons.replace('{count}', '8'))).toBeTruthy();
    expect(screen.getByText(P.testNotice)).toBeTruthy();
    expect(screen.getByRole('link', { name: P.button }).getAttribute('href')).toBe(
      'http://api.test/pay/tok_1/checkout',
    );
  });

  it('a converted link: the quoted price, both amounts and one calm line, in riyals', async () => {
    show({ amount: 107, currency: 'SAR', original: { amount: 11, currency: 'OMR' } });
    expect(
      await screen.findByText(P.amount.replace('{amount}', '11').replace('{currency}', 'ر.ع')),
    ).toBeTruthy();
    expect(
      screen.getByText('11 ر.ع = 107 ر.س · يُخصم المبلغ بالريال السعودي بما يعادله'),
    ).toBeTruthy();
    expect(
      screen.queryByText(P.amount.replace('{amount}', '107').replace('{currency}', 'ر.س')),
    ).toBeNull();
  });

  it('not converted (null or an older answer): the page shows only its amount', async () => {
    show({ original: null });
    expect(
      await screen.findByText(P.amount.replace('{amount}', '261').replace('{currency}', 'ر.س')),
    ).toBeTruthy();
    expect(screen.queryByText(/يُخصم المبلغ/)).toBeNull();
  });

  it('back from Stripe: ?done=1 thanks with no second button; ?cancelled=1 says so and keeps it', async () => {
    show({}, { done: true });
    expect(await screen.findByText(P.thanks)).toBeTruthy();
    expect(screen.queryByRole('link', { name: P.button })).toBeNull();
  });

  it('a live key (sandbox false): no test notice, the page and its button as usual', async () => {
    show({ sandbox: false });
    expect(await screen.findByRole('link', { name: P.button })).toBeTruthy();
    expect(screen.queryByText(P.testNotice)).toBeNull();
  });

  it('?cancelled=1 keeps «ادفع الآن»', async () => {
    show({}, { cancelled: true });
    expect(await screen.findByText(P.back)).toBeTruthy();
    expect(screen.getByRole('link', { name: P.button })).toBeTruthy();
  });

  it.each([
    ['paid', P.paid],
    ['expired', P.expired],
    ['cancelled', P.cancelled],
    ['processing', P.processing],
  ] as const)('%s: its line and no button', async (status, line) => {
    show({ status });
    expect(await screen.findByText(line)).toBeTruthy();
    expect(screen.queryByRole('link', { name: P.button })).toBeNull();
  });

  it('a wrong token (404): «هذا الرابط غير صحيح»', async () => {
    call.mockRejectedValue(new ApiError(404, { code: 'link_not_found' }));
    renderWithClient(<PayPage token="nope" back={{}} />);
    expect(await screen.findByText(P.notFound)).toBeTruthy();
  });
});
