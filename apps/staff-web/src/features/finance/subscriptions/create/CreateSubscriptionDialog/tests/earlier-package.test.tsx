import type { SubscriptionView } from '@ab/money';
import { soldPackage } from '@ab/money/testing';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import { currencySymbol, moneyText, packageName } from '@/features/finance/subscriptions/format';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { dateLabel } from '@/features/teaching/schedule';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const sent = z.looseObject({ clientRequestId: z.uuid() });
/** The packages made, by id; `lost` ones are made and never answered. */
const server = { made: new Map<string, SubscriptionView>(), ids: [''], lost: false };
const app = { client: appClient() };

beforeEach(() => {
  mockApi.reset();
  app.client = appClient();
  Object.assign(server, { made: new Map(), ids: [], lost: false });
  mockApi.onWrite(({ path, body }) => {
    if (path !== '/subscriptions') return WEEKLY.price_source;
    const { clientRequestId: id } = sent.parse(body);
    server.ids.push(id);
    const pkg = server.made.get(id) ?? { ...WEEKLY, ...soldPackage(body, WEEKLY) };
    server.made.set(id, pkg);
    if (server.lost) throw new TypeError('no answer');
    return pkg;
  });
});

function open() {
  const onSaved = vi.fn();
  const { unmount } = render(
    <QueryClientProvider client={app.client}>
      <CreateSubscriptionDialog student={WEEKLY.student} onClose={vi.fn()} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const box = (name: string) => dialog.getByLabelText<HTMLInputElement>(name);
  const write = (name: string, value: string) => fireEvent.change(box(name), { target: { value } });
  const press = async (lost = false) => {
    server.lost = lost;
    const before = server.ids.length;
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    await vi.waitFor(() => expect(server.ids).toHaveLength(before + 1));
  };
  /** The one line that is shown. */
  const told = async (line: string) =>
    vi.waitFor(() => expect(dialog.getByRole('alert').textContent).toBe(line));
  const lose = async () => {
    await press(true);
    await told(t.subscriptions.mobile.offline);
  };
  return { dialog, box, write, press, told, lose, onSaved, leave: unmount };
}

/** What the form says of the package that the lost try made. */
function madeEarlier(minutes: '45' | '60') {
  const [pkg = WEEKLY] = server.made.values();
  return t.subscriptions.madeEarlier
    .replace('{package}', packageName(pkg))
    .replace('{duration}', t.pricing.durations[minutes])
    .replace('{price}', moneyText(pkg.price, pkg.currency))
    .replace('{day}', dateLabel(pkg.starts_on));
}

const { customPrice, duration, startsOn, notes } = t.subscriptions;

it('a lost package of another length is named, not called saved; the next press makes its own', async () => {
  const { box, write, press, told, lose, onSaved } = open();
  write(notes, 'بعد المدرسة');
  await lose();
  write(duration, '60');
  await press();
  await told(madeEarlier('45'));
  expect(onSaved).not.toHaveBeenCalled();
  expect([box(duration).value, box(notes).value]).toEqual(['60', 'بعد المدرسة']);
  expect(server.made.size).toBe(1);
  await press();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect([...server.made.values()].map((pkg) => pkg.duration)).toEqual([45, 60]);
});

it('another own price is another package too', async () => {
  const { dialog, write, press, told, lose, onSaved } = open();
  const own = customPrice.label.replace('{currency}', currencySymbol(WEEKLY.currency));
  fireEvent.click(dialog.getByRole('button', { name: t.paymentLinks.customAmount }));
  await dialog.findByLabelText(own);
  write(own, '100');
  await lose();
  write(own, '80');
  await press();
  await told(madeEarlier('45'));
  expect(onSaved).not.toHaveBeenCalled();
  await press();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect([...server.made.values()].map((pkg) => pkg.price)).toEqual([100, 80]);
});

it('another first day is another package too', async () => {
  const { write, press, told, lose, onSaved } = open();
  await lose();
  write(startsOn, '2099-01-01');
  await press();
  await told(madeEarlier('45'));
  expect(onSaved).not.toHaveBeenCalled();
});

it('closed after a lost answer and opened for another length: the same id, and the first is named', async () => {
  const first = open();
  await first.lose();
  first.leave();
  const { write, press, told, onSaved } = open();
  write(duration, '60');
  await press();
  await told(madeEarlier('45'));
  expect(new Set(server.ids).size).toBe(1);
  expect(onSaved).not.toHaveBeenCalled();
});

it('a lost package that has been paid since is not the one sold now', async () => {
  const { press, told, lose, onSaved } = open();
  await lose();
  server.made.forEach((pkg) => Object.assign(pkg, { paid: pkg.price, status: 'active' }));
  await press();
  await told(madeEarlier('45'));
  expect(onSaved).not.toHaveBeenCalled();
  await press();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(server.made.size).toBe(2);
});
