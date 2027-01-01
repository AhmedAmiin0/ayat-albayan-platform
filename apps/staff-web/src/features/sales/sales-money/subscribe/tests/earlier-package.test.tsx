import type { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { moneyText } from '@/features/finance/subscriptions';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { OPEN_SUB, SALES_QUOTE, student } from '@/features/sales/sales-money/sales-money-fixture';
import { openSale } from '@/features/sales/sales-money/subscribe/testing/open-sale';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import { settled } from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';
import { dateLabel } from '@/features/teaching/schedule';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const never = () => new Promise<never>(() => undefined);
const price = moneyText(SALES_QUOTE.afterDiscount, OPEN_SUB.currency);
/** What the form says of the package of twelve lessons that an earlier try made. */
const madeEarlier = (minutes: '45' | '60') =>
  t.subscriptions.madeEarlier
    .replace('{package}', t.enums.packageSize['12'])
    .replace('{duration}', t.pricing.durations[minutes])
    .replace('{price}', price)
    .replace('{day}', dateLabel(OPEN_SUB.starts_on));

describe.each(['package', 'renewal'] as const)('%s: one that an earlier try sold', (what) => {
  let server = salesMoneyServer([]);
  let client: QueryClient = appClient();
  const open = () => openSale(client, MONEY_FORMS[what]);

  beforeEach(() => {
    const status = what === 'renewal' ? 'expired' : 'trial';
    server = salesMoneyServer([student({ status, renew_due: what === 'renewal' })]);
    client = appClient();
    mockApi.reset();
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
  });

  it('is named when another length is wanted by now; the next press sells that one', async () => {
    server.answers.next('lost');
    const { dialog, minutes, ofMinutes, pay, booked } = await open();
    await pay();
    ofMinutes('60');
    server.answers.next('answered');
    await pay();
    expect(dialog.getByRole('alert').textContent).toBe(madeEarlier('45'));
    expect([booked(), minutes(), server.booked()]).toEqual([false, '60', ['سهيلة: 45']]);
    await pay();
    expect([booked(), server.booked()]).toEqual([true, ['سهيلة: 45', 'سهيلة: 60']]);
  });

  it('is named by a form opened during its save, which shows another length', async () => {
    server.answers.next('held');
    const first = await open();
    first.ofMinutes('60');
    await first.pay();
    first.leave();
    const { dialog, minutes, booked } = await open();
    expect(minutes()).toBe('45');
    server.answers.answer();
    await settled();
    expect(dialog.getByRole('alert').textContent).toBe(madeEarlier('60'));
    expect([booked(), server.booked()]).toEqual([false, ['سهيلة: 60']]);
  });

  it('is named by a form opened during its save, which was then lost', async () => {
    server.answers.next('held');
    const first = await open();
    first.ofMinutes('60');
    await first.pay();
    first.leave();
    const { dialog, pay, booked } = await open();
    server.answers.lose();
    await settled();
    server.answers.next('answered');
    await pay();
    expect(dialog.getByRole('alert').textContent).toBe(madeEarlier('60'));
    expect([booked(), server.booked()]).toEqual([false, ['سهيلة: 60']]);
  });

  it('is named by a form opened again on the family as it was', async () => {
    server.answers.next('lost');
    const first = await open();
    mockApi.onRead(never);
    await first.pay();
    first.leave();
    const { dialog, ofMinutes, pay } = await open();
    ofMinutes('60');
    server.answers.next('answered');
    await pay();
    expect(dialog.getByRole('alert').textContent).toBe(madeEarlier('45'));
    expect(server.booked()).toEqual(['سهيلة: 45']);
  });
});

describe('paid in full since, so that the family no longer shows it', () => {
  it('is named and not paid again; the next press sells a second one', async () => {
    const server = salesMoneyServer([student()]);
    const client = appClient();
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
    server.answers.next('lost');
    const first = await openSale(client, MONEY_FORMS.package);
    await first.pay();
    first.leave();
    server.answers.next('answered');
    server.payInFull();
    await client.invalidateQueries();
    const { dialog, pay, booked } = await openSale(client, MONEY_FORMS.package);
    await pay();
    expect(dialog.getByRole('alert').textContent).toBe(madeEarlier('45'));
    expect([booked(), server.booked()]).toEqual([false, ['سهيلة: 45']]);
    await pay();
    expect([booked(), server.booked()]).toEqual([true, ['سهيلة: 45', 'سهيلة: 45']]);
  });
});

describe('opened again once the family shows the lost package', () => {
  it.each(['45', '60'])('a package of %s minutes is one of its own', async (length) => {
    const server = salesMoneyServer([student()]);
    const client = appClient();
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
    server.answers.next('lost');
    const first = await openSale(client, MONEY_FORMS.package);
    await first.pay();
    first.leave();
    const { ofMinutes, pay, booked } = await openSale(client, MONEY_FORMS.package);
    ofMinutes(length);
    server.answers.next('answered');
    await pay();
    expect([booked(), server.booked()]).toEqual([true, ['سهيلة: 45', `سهيلة: ${length}`]]);
  });
});
