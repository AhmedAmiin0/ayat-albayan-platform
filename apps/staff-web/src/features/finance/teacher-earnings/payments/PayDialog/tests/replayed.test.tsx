import { fireEvent } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockApi, openDialog, payApp, payment, saidSame } from './pay-dialog.fixture';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

/** 20 gets no answer and its window is closed; it is pressed again once 50 more is paid. */
async function pressedAgain(replayed: boolean) {
  const { client, lose } = payApp();
  const first = openDialog(client);
  first.type('20');
  await first.pay(1);
  await lose();
  first.leave();
  mockApi.onWrite(() => ({ ...payment(20), replayed }));
  const second = openDialog(client, { paid: 50 });
  second.type('20');
  await second.pay(2);
  return second;
}

it('a colleague paid meanwhile, and this press is the one booked: it is saved', async () => {
  const { dialog, onSaved } = await pressedAgain(false);
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledWith(false));
  expect(dialog.queryByText(saidSame(20))).toBeNull();
});

it('the first press was booked: it is named as an earlier one', async () => {
  const { dialog, onSaved } = await pressedAgain(true);
  expect(await dialog.findByText(saidSame(20))).toBeTruthy();
  expect(onSaved).not.toHaveBeenCalled();
});

it('its day is corrected after a lost answer: what was booked is named, not called saved', async () => {
  const { client, lose } = payApp();
  const { dialog, type, pay, onSaved } = openDialog(client);
  type('20');
  await pay(1);
  await lose();
  fireEvent.change(dialog.getByLabelText(new RegExp(t.payments.paidAt)), {
    target: { value: '2026-09-20' },
  });
  mockApi.onWrite(() => payment(20));
  await pay(2);
  expect(await dialog.findByText(saidSame(20))).toBeTruthy();
  expect(onSaved).not.toHaveBeenCalled();
});
