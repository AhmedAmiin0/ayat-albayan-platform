import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { paymentLinkCalls } from '../payment-links-api';

const ID = '00000000-0000-4000-8000-0000000000c1';

const link = {
  id: ID,
  url: 'https://api.example.test/pay/tok',
  kind: 'new',
  status: 'open',
  amount: 120,
  currency: 'SAR',
  reference_price: 145,
  student: { id: ID, code: 'AB-0001', name: 'S' },
  subscription_id: null,
  package: '4',
  lessons: 4,
  duration: 90,
  expires_at: '2026-11-30T08:00:00.000Z',
  paid_at: null,
  created_at: '2026-11-27T08:00:00.000Z',
};

const body = {
  studentId: ID,
  pricing: { tier: 'weekly' as const },
  amount: 120,
  currency: 'SAR' as const,
  clientRequestId: ID,
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('paymentLinkCalls', () => {
  it('lists the links under /sales/payment-links', async () => {
    const { client, request } = clientAnswering([link]);
    await expect(paymentLinkCalls(client).list()).resolves.toEqual([link]);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/sales/payment-links' }));
  });

  it('quotes, makes and cancels a link with the body and id it is given', async () => {
    const { client, request } = clientAnswering(link);
    await paymentLinkCalls(client).create(body);
    await paymentLinkCalls(client).cancel(ID);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ method: 'POST', path: '/sales/payment-links', body })],
      [expect.objectContaining({ method: 'POST', path: `/sales/payment-links/${ID}/cancel` })],
    ]);
  });

  it('sends the quote body and returns the price without the fx internals', async () => {
    const quote = {
      package: 'weekly',
      lessons: 4,
      duration: 90,
      currency: 'SAR',
      discount: 0,
      afterDiscount: 145,
      perLesson: 36.25,
    };
    const rest = { max_discount_pct: null, min_amount: null, converted_from: null };
    const answer = { quote: { ...quote, price: 145 }, ...rest };
    const { client, request } = clientAnswering(answer);
    const asked = { studentId: ID, pricing: body.pricing };
    // An answer without open_packages (an older API) reads as none.
    const read = { ...answer, quote, open_packages: [] };
    await expect(paymentLinkCalls(client).quote(asked)).resolves.toEqual(read);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/sales/payment-links/quote', body: asked }),
    );
  });

  it('throws bad_response for a link of an unknown status', async () => {
    const { client } = clientAnswering([{ ...link, status: 'lost' }]);
    const error: unknown = await paymentLinkCalls(client)
      .list()
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ body: { code: 'bad_response' } });
  });
});
