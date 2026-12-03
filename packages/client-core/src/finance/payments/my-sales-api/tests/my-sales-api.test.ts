import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { mySalesCalls } from '../my-sales-api';

const ID = '00000000-0000-4000-8000-0000000000c1';

const payment = {
  id: ID,
  student: { id: ID, code: 'AB-0001', name: 'S' },
  kind: 'payment',
  amount: 400,
  currency: 'SAR',
  method: 'cash',
  paid_at: '2026-10-02T08:00:00.000Z',
  note: null,
};

const earnings = {
  terms: null,
  this_month: {},
  commissions_total: {},
  wallet: { SAR: { due: 40, paid: 0, this_month: 40 } },
  statements: [],
  current_month: '2026-10',
};

describe('mySalesCalls: the signed-in assistant', () => {
  it('reads the own students, earnings and payments under /sales/me', async () => {
    const api = answeringCall([]);
    await mySalesCalls(api.call).students();
    await mySalesCalls(api.call).payments();
    expect(api.reads()).toEqual([
      { method: 'GET', path: '/sales/me/students' },
      { method: 'GET', path: '/sales/me/payments' },
    ]);
    const api2 = answeringCall(earnings);
    await expect(mySalesCalls(api2.call).earnings()).resolves.toEqual(earnings);
    expect(api2.reads()).toEqual([{ method: 'GET', path: '/sales/me/earnings' }]);
  });

  it('pages the own commissions with the page and size it is given', async () => {
    const api = answeringCall({ items: [], total: 0, page: 2, pageSize: 20 });
    await mySalesCalls(api.call).commissions({ page: 2, pageSize: 20 });
    expect(api.reads()).toEqual([
      { method: 'GET', path: '/sales/me/commissions?page=2&pageSize=20' },
    ]);
  });

  it('throws bad_response for a payment of an unknown method', async () => {
    const api = answeringCall([{ ...payment, method: 'cheque' }]);
    const error: unknown = await mySalesCalls(api.call)
      .payments()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ body: { code: 'bad_response' } });
  });
});
