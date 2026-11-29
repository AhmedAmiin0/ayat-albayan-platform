import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { payoutCalls } from '../payouts-api';

const ID = '00000000-0000-4000-8000-0000000000e1';
const payout = {
  id: ID,
  teacher: { id: '00000000-0000-4000-8000-0000000000e2', display_name_ar: 'T' },
  month: '2026-09',
  lessons_count: 2,
  amount: 140,
  currency: 'EGP',
  status: 'approved',
  approved_at: '2026-10-01T08:00:00.000Z',
  paid_at: null,
  breakdown: { lines: [], lesson_ids: [], statuses: [] },
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('payoutCalls: reads', () => {
  it('reads a month of payouts', async () => {
    const { client, request } = clientAnswering([payout]);
    await expect(payoutCalls(client).month('2026-09')).resolves.toEqual([payout]);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/payouts?month=2026-09' }),
    );
  });

  it('has no read of the signed-in teacher own payouts', () => {
    const { client } = clientAnswering([payout]);
    expect(Object.keys(payoutCalls(client))).not.toContain('mine');
  });

  it('reads a payout receipt link', async () => {
    const link = { url: 'https://files.example/r.pdf', expires_at: 'e' };
    const { client, request } = clientAnswering(link);
    await expect(payoutCalls(client).receipt(ID)).resolves.toEqual(link);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/payouts/${ID}/receipt` }),
    );
  });

  it('throws bad_response for a payout in another currency', async () => {
    const { client } = clientAnswering([{ ...payout, currency: 'USD' }]);
    const error: unknown = await payoutCalls(client)
      .month('2026-09')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ body: { code: 'bad_response' } });
  });
});

describe('payoutCalls: moves', () => {
  it('generates a month and moves a payout along its statuses', async () => {
    const { client, request } = clientAnswering(payout);
    const calls = payoutCalls(client);
    await calls.approve(ID);
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'POST', path: `/payouts/${ID}/approve` }),
    );
    await calls.reopen(ID);
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'POST', path: `/payouts/${ID}/reopen` }),
    );
    await calls.unpay(ID, 'paid twice');
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: `/payouts/${ID}/unpay`,
        body: {
          reason: 'paid twice',
        },
      }),
    );
  });

  it('pays a payout with its receipt', async () => {
    const { client, request } = clientAnswering(payout);
    const body = { method: 'bank', note: null, receiptPath: null } as const;
    await payoutCalls(client).pay(ID, body);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/payouts/${ID}/pay`, body }),
    );
  });

  it('generates the drafts of a month', async () => {
    const result = { month: '2026-09', payouts: [payout], missing_rates: [] };
    const { client, request } = clientAnswering(result);
    await expect(payoutCalls(client).generate('2026-09')).resolves.toEqual(result);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/payouts/2026-09/generate' }),
    );
  });
});
