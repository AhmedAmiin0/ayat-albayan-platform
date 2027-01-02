import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { fireEvent } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { currencySymbol } from '@/features/finance/subscriptions/format';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { madeEarlier, packageWindow } from './package-window.fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@/features/people/auth', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  usePermissions: () => ({ can: () => true }),
}));

let app = packageWindow(mockApi);
beforeEach(() => {
  app = packageWindow(mockApi);
});

const { customPrice, discount, duration, startsOn, notes } = t.subscriptions;

it('a lost package of another length is named, not called saved; the next press makes its own', async () => {
  const { server, open } = app;
  const { box, write, press, told, lose, onSaved } = open();
  write(notes, 'بعد المدرسة');
  await lose();
  write(duration, '60');
  await press();
  await told(madeEarlier(server));
  expect(onSaved).not.toHaveBeenCalled();
  expect([box(duration).value, box(notes).value]).toEqual(['60', 'بعد المدرسة']);
  expect(server.made.size).toBe(1);
  await press();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect([...server.made.values()].map((pkg) => pkg.duration)).toEqual([45, 60]);
});

it('another own price is another package too', async () => {
  const { server, open } = app;
  const { dialog, write, press, told, lose, onSaved } = open();
  const own = customPrice.label.replace('{currency}', currencySymbol(WEEKLY.currency));
  fireEvent.click(dialog.getByRole('button', { name: t.paymentLinks.customAmount }));
  await dialog.findByLabelText(own);
  write(own, '100');
  await lose();
  write(own, '80');
  await press();
  await told(madeEarlier(server));
  expect(onSaved).not.toHaveBeenCalled();
  expect([...server.made.values()].map((pkg) => pkg.price)).toEqual([100]);
});

it('another first day is another package too', async () => {
  const { server, open } = app;
  const { write, press, told, lose, onSaved } = open();
  await lose();
  write(startsOn, '2099-01-01');
  await press();
  await told(madeEarlier(server));
  expect(onSaved).not.toHaveBeenCalled();
});

it('closed after a lost answer and opened for another length: the same id, and the first is named', async () => {
  const { server, open } = app;
  const first = open();
  await first.lose();
  first.leave();
  const { write, press, told, onSaved } = open();
  write(duration, '60');
  await press();
  await told(madeEarlier(server));
  expect(new Set(server.ids).size).toBe(1);
  expect(onSaved).not.toHaveBeenCalled();
});

it('a lost package that has been paid since is not the one sold now', async () => {
  const { server, open } = app;
  const { press, told, lose, onSaved } = open();
  await lose();
  server.made.forEach((pkg) => Object.assign(pkg, { paid: pkg.price, status: 'active' }));
  await press();
  await told(madeEarlier(server));
  expect(onSaved).not.toHaveBeenCalled();
  await press();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(server.made.size).toBe(2);
});

it('opened again during a save: a package that is not on the form is named, not called saved', async () => {
  const { server, open } = app;
  const first = open();
  first.write(duration, '60');
  const answer = await first.hold();
  first.leave();
  const { box, told, onSaved } = open();
  expect(box(duration).value).toBe('45');
  answer();
  await told(madeEarlier(server));
  expect(onSaved).not.toHaveBeenCalled();
});

it('another discount is another package, also when its price has not come yet', async () => {
  const { server, open } = app;
  const { box, dialog, write, press, told, lose, onSaved } = open();
  await vi.waitFor(() => expect(dialog.getByRole('figure').ariaBusy).toBe('false'));
  await lose();
  server.unpriced = true;
  write(discount, '10');
  await press();
  await told(madeEarlier(server));
  expect(onSaved).not.toHaveBeenCalled();
  expect(box(discount).value).toBe('10');
});

it('lessons used before that the first try did not know make another package', async () => {
  const { server, open } = app;
  const { dialog, write, press, told, lose, onSaved } = open();
  write(startsOn, '2020-01-01');
  await lose();
  fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.usedBeforeMore }));
  await press();
  await told(madeEarlier(server));
  expect(onSaved).not.toHaveBeenCalled();
});
