import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { EXPENSE_ID, expenseRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import {
  ADMIN,
  moneyApp,
  resetMocks,
  type Mocks,
} from '@/modules/finance/subscriptions/tests/test-app';

// Rule 8 on POST /expenses: one clientRequestId per expense form, re-sent on every retry.
const REQUEST = '00000000-0000-4000-8000-0000000000ee';
const body = { month: '2026-09', category: 'ads', amount: 8000, clientRequestId: REQUEST };
const post = { method: 'POST', url: '/expenses', body } as const;

describe('POST /expenses retries (rule 8)', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof moneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await moneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    m.expenses.byRequest.mockResolvedValue(null);
  });

  it('stores the key with the expense', async () => {
    m.expenses.insert.mockResolvedValue(expenseRow({ client_request_id: REQUEST }));
    expect((await call(post)).statusCode).toBe(201);
    expect(m.expenses.insert).toHaveBeenCalledWith(
      expect.objectContaining({ client_request_id: REQUEST }),
    );
  });

  it('a retry after a lost answer returns the first expense: no second row, no audit', async () => {
    m.expenses.byRequest.mockResolvedValue(expenseRow({ created_by: ADMIN.id }));
    const res = await call(post);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ id: EXPENSE_ID });
    expect(m.expenses.insert).not.toHaveBeenCalled();
    expect(m.audit.record).not.toHaveBeenCalled();
  });

  it('two saves at once: the loser hits the unique key and returns the winner’s expense', async () => {
    m.expenses.insert.mockResolvedValue(null);
    m.expenses.byRequest
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(expenseRow({ created_by: ADMIN.id }));
    const res = await call(post);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ id: EXPENSE_ID });
    expect(m.audit.record).not.toHaveBeenCalled();
  });

  it('a key someone else used answers 409, never their expense', async () => {
    m.expenses.byRequest.mockResolvedValue(expenseRow({ created_by: 'someone-else' }));
    const res = await call(post);
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'client_request_reused' });
  });

  it('an installed app that sends no key still records the expense', async () => {
    m.expenses.insert.mockResolvedValue(expenseRow());
    const { clientRequestId: _none, ...old } = body;
    expect((await call({ ...post, body: old })).statusCode).toBe(201);
    expect(m.expenses.byRequest).not.toHaveBeenCalled();
    expect(m.expenses.insert).toHaveBeenCalledWith(
      expect.objectContaining({ client_request_id: null }),
    );
  });

  it('rejects a key that is not a uuid', async () => {
    const res = await call({ ...post, body: { ...body, clientRequestId: 'x' } });
    expect(res.statusCode).toBe(400);
  });
});
