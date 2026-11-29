import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { assistantPayCalls } from '../assistant-pay-api';

const A = '00000000-0000-4000-8000-0000000000a1';
const S = '00000000-0000-4000-8000-0000000000a2';
const terms = { assistant_id: A, commission: null, salary: null, renewal_share_percent: 50 };
const commission = {
  id: S,
  assistant: { id: A, name: 'A' },
  student: { id: S, code: 'AB-0001', name: 'S' },
  subscription_id: null,
  kind: 'first',
  share_percent: 100,
  type: 'percent',
  rate: 10,
  base_amount: 400,
  base_currency: 'SAR',
  amount: 40,
  currency: 'SAR',
  earned_at: '2026-10-01T08:00:00.000Z',
  status: 'earned',
  void_reason: null,
  voided_at: null,
  statement_id: null,
};

describe('assistantPayCalls: reads', () => {
  it('reads every assistant terms and who brought a student', async () => {
    const api = answeringCall([{ ...terms, name: 'A' }]);
    await assistantPayCalls(api.call).terms();
    expect(api.reads().at(-1)).toEqual({ method: 'GET', path: '/assistant-pay/terms' });
    api.answer('GET', `/assistant-pay/brought-by/${S}`, { assistant: null, brought_at: null });
    await assistantPayCalls(api.call).broughtByOf(S);
    expect(api.reads().at(-1)).toEqual({ method: 'GET', path: `/assistant-pay/brought-by/${S}` });
  });

  it('reads the ledger with only the filters given', async () => {
    const api = answeringCall([commission]);
    const from = '2026-10-01T00:00:00.000Z';
    await expect(assistantPayCalls(api.call).ledger({ assistantId: A, from })).resolves.toEqual([
      commission,
    ]);
    expect(api.reads()).toEqual([
      {
        method: 'GET',
        path: `/assistant-pay/commissions?assistantId=${A}&from=2026-10-01T00%3A00%3A00.000Z`,
      },
    ]);
  });

  it('throws bad_response for a commission of an unknown status', async () => {
    const api = answeringCall([{ ...commission, status: 'paid' }]);
    const error: unknown = await assistantPayCalls(api.call)
      .ledger({})
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ body: { code: 'bad_response' } });
  });
});

describe('assistantPayCalls: writes', () => {
  it('saves terms with PUT and voids a commission with its reason', async () => {
    const api = answeringCall(terms);
    const body = { commission: null, salary: null };
    await assistantPayCalls(api.call).saveTerms(A, body);
    expect(api.writes().at(-1)).toEqual({ method: 'PUT', path: `/assistant-pay/terms/${A}`, body });
    api.answer('POST', `/assistant-pay/commissions/${S}/void`, { id: S });
    await assistantPayCalls(api.call).voidCommission(S, 'counted twice');
    expect(api.writes().at(-1)).toEqual({
      method: 'POST',
      path: `/assistant-pay/commissions/${S}/void`,
      body: { reason: 'counted twice' },
    });
  });

  it('sets who brought students with POST /assistant-pay/brought-by', async () => {
    const api = answeringCall({ changed: 1 });
    const body = { studentIds: [S], assistantId: A };
    await expect(assistantPayCalls(api.call).setBroughtBy(body)).resolves.toEqual({
      changed: 1,
    });
    expect(api.writes()).toEqual([{ method: 'POST', path: '/assistant-pay/brought-by', body }]);
  });
});
