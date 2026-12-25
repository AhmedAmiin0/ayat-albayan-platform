import { beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { quotedFor } from '@ab/money/testing';
import { moneyText } from '@/features/finance/subscriptions';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { SALES_QUOTE, student } from '@/features/sales/sales-money/sales-money-fixture';
import { openSale } from '@/features/sales/sales-money/subscribe/testing/open-sale';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

let server = salesMoneyServer([student()]);
beforeEach(() => {
  server = salesMoneyServer([student()]);
  mockApi.reset();
  mockApi.onRead(server.read);
  mockApi.onWrite(server.write);
});

const pricing = { tier: 'standard', duration: 45, discount: 10 };
const priceText = (price: number) => moneyText(price, SALES_QUOTE.currency);
const FULL = priceText(SALES_QUOTE.afterDiscount);
const TEN_OFF = priceText(quotedFor({ pricing }, SALES_QUOTE).afterDiscount);

type Sale = Awaited<ReturnType<typeof openSale>>;

const shows = (at: Sale, price: string) =>
  vi.waitFor(() => expect(at.dialog.getByRole('figure').textContent).toContain(price));

/** The first try fails so; what is picked after it changes the price alone. */
async function failedThen(
  fate: 'lost' | 'refused',
  before: (at: Sale) => void,
  after: (at: Sale) => void,
) {
  const at = await openSale(appClient(), MONEY_FORMS.package);
  await shows(at, FULL);
  before(at);
  server.answers.next(fate);
  await at.pay();
  server.answers.next('answered');
  after(at);
  return at;
}

it('another discount after a lost answer: the first package is named, not sold as this one', async () => {
  const at = await failedThen(
    'lost',
    () => undefined,
    ({ tap }) => tap(t.pricing.discounts['10']),
  );
  await shows(at, TEN_OFF);
  await at.pay();
  expect(at.dialog.getByRole('alert').textContent).toContain(FULL);
  expect([at.booked(), server.booked()]).toEqual([false, ['سهيلة: 45']]);
});

it('an own price switched off after a lost answer: the first package is named', async () => {
  const own = t.paymentLinks.customAmount;
  const at = await failedThen(
    'lost',
    ({ tap, ownPrice }) => {
      tap(own);
      ownPrice('200');
    },
    ({ tap }) => tap(own),
  );
  await at.pay();
  expect(at.dialog.getByRole('alert').textContent).toContain(priceText(200));
  expect(at.booked()).toBe(false);
});

it('another discount after a try that made nothing: its package is the one that was wanted', async () => {
  const at = await failedThen(
    'refused',
    () => undefined,
    ({ tap }) => tap(t.pricing.discounts['10']),
  );
  await shows(at, TEN_OFF);
  await at.pay();
  expect([at.booked(), server.booked()]).toEqual([true, ['سهيلة: 45']]);
});
