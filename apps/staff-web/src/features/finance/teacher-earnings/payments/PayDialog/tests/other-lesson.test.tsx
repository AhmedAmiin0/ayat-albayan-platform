import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { moneyText } from '@/features/finance/subscriptions';
import {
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

const left = (count: number, amount: number) =>
  t.earnings.chosenSummary
    .replace('{count}', String(count))
    .replace('{amount}', moneyText(amount, 'EGP'));
const BOTH = new Map([...ONE, ...TWO]);
const OWED_FOR_BOTH = [...BOTH.values()].reduce((sum, row) => sum + row.outstanding, 0);

describe('PayDialog: what an earlier payment is taken off from', () => {
  it('found on its way for another lesson: this one still owes all, and can be paid', async () => {
    await leftDuringTheSave(app.client, ONE);
    const { dialog, type, pay, onSaved } = openDialog(app.client, { selected: TWO });
    app.line.resolve({ ...payment(20), replayed: false });
    expect(await dialog.findByText(said(20))).toBeTruthy();
    expect(dialog.getByText(left(1, OWED_FOR_TWO))).toBeTruthy();
    mockApi.onWrite(() => ({ ...payment(OWED_FOR_TWO), replayed: false }));
    type(String(OWED_FOR_TWO));
    await pay(2);
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
  });

  it('lost for another lesson, and pressed for this one: this one still owes all', async () => {
    await leftDuringTheSave(app.client, ONE);
    await app.lose();
    const { dialog, type, pay } = openDialog(app.client, { selected: TWO });
    type(String(OWED_FOR_TWO));
    mockApi.onWrite(() => payment(20));
    await pay(2);
    expect(await dialog.findByText(said(20))).toBeTruthy();
    expect(dialog.getByText(left(1, OWED_FOR_TWO))).toBeTruthy();
  });

  it('for lessons of which this is one: it is taken off', async () => {
    await leftDuringTheSave(app.client, ONE);
    const { dialog } = openDialog(app.client, { selected: BOTH });
    app.line.resolve({ ...payment(20), replayed: false });
    expect(await dialog.findByText(said(20))).toBeTruthy();
    expect(dialog.getByText(left(2, OWED_FOR_BOTH - 20))).toBeTruthy();
  });
});
