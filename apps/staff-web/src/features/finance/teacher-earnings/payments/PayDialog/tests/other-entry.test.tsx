import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { moneyText } from '@/features/finance/subscriptions';
import {
  amountOf,
  leftDuringTheSave,
  mockApi,
  ONE,
  openDialog,
  OWED_FOR_TWO,
  payApp,
  payment,
  said,
  TWO,
} from './pay-dialog.fixture';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

let app = payApp();
beforeEach(() => {
  app = payApp();
});

describe('PayDialog: opened again while an earlier payment is on its way', () => {
  it('for another lesson: the earlier payment does not pass for this one', async () => {
    await leftDuringTheSave(app.client, ONE);
    const { dialog, onSaved } = openDialog(app.client, { selected: TWO });
    expect(amountOf(dialog)).toBe(String(OWED_FOR_TWO));
    app.line.resolve(payment(20));
    expect(await dialog.findByText(said(20))).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('no amount can be entered while it waits for the answer', async () => {
    await leftDuringTheSave(app.client);
    const { dialog } = openDialog(app.client);
    const amount = dialog.getByRole('textbox', { name: new RegExp(t.payments.amount) });
    expect(amount.matches(':disabled')).toBe(true);
    app.line.reject(new TypeError('network'));
    await waitFor(() => expect(amount.matches(':disabled')).toBe(false));
  });

  it('left as it was opened: it is that payment', async () => {
    await leftDuringTheSave(app.client);
    const { dialog, onSaved } = openDialog(app.client);
    expect(amountOf(dialog)).toBe('20');
    app.line.resolve(payment(20));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  });

  it('its answer is lost: the entry stands, and the next press sends it again', async () => {
    await leftDuringTheSave(app.client);
    const { dialog, pay } = openDialog(app.client);
    await app.lose();
    expect(amountOf(dialog)).toBe('20');
    await pay(2);
    const [lost, again] = mockApi.writes();
    expect(again?.body).toEqual({ ...Object(lost?.body), paidAt: expect.any(String) });
  });

  it('the sum it opened on tells whether what was booked is still to be taken off', async () => {
    const left = (amount: number) =>
      t.earnings.chosenSummary
        .replace('{count}', '1')
        .replace('{amount}', moneyText(amount, 'EGP'));
    await leftDuringTheSave(app.client);
    const before = openDialog(app.client, { selected: TWO });
    const after = openDialog(app.client, { selected: TWO, paid: 20 });
    app.line.resolve(payment(20));
    expect(await before.dialog.findByText(said(20))).toBeTruthy();
    expect(await after.dialog.findByText(said(20))).toBeTruthy();
    expect(before.dialog.getByText(left(OWED_FOR_TWO - 20))).toBeTruthy();
    expect(after.dialog.getByText(left(OWED_FOR_TWO))).toBeTruthy();
  });
});
