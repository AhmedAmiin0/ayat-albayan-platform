import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answerOfRejection } from '@/common/db/testing/db-answer';
import { PricingService } from '@/modules/finance/pricing/pricing.service';
import { fakePriceTables, V1, V2 } from '@/modules/finance/price-lists/tests/price-tables.fakes';
import { SubscriptionCreator } from './subscription-creator';

const S = '00000000-0000-4000-8000-0000000000b1';
const REQ = '00000000-0000-4000-8000-0000000000d1';
const VIEW = { id: 'sub-1', student: { id: S } };
const create = {
  studentId: S,
  pricing: { tier: 'starter', duration: 45, discount: 0, country: 'SA' },
  startsOn: '2026-12-17',
  clientRequestId: REQ,
} as const;

function deps() {
  const tables = fakePriceTables(V2);
  return {
    tables,
    subs: {
      studentForQuote: vi.fn(async () => ({ id: S, country: 'SA' })),
      byRequest: vi.fn(async () => null),
    },
    service: { add: vi.fn(async (_row: object, _actor: string) => VIEW), get: vi.fn() },
    starts: { startsOn: vi.fn(async () => '2026-12-17') },
    pricing: new PricingService({ rateSarTo: vi.fn() } as never, tables as never),
  };
}

let d: ReturnType<typeof deps>;
let creator: SubscriptionCreator;
beforeEach(() => {
  d = deps();
  creator = new SubscriptionCreator(
    d.subs as never,
    d.pricing,
    d.service as never,
    { starts: d.starts, tables: d.tables } as never,
  );
});

const stored = () => d.service.add.mock.calls.at(0)?.at(0);

describe('SubscriptionCreator prices from the student’s version (docs/71 Part 4)', () => {
  it('a student pinned to v1 keeps v1 prices after v2 is published', async () => {
    d.tables.forStudent.mockResolvedValue(V1);
    expect(await creator.quote(create)).toMatchObject({ price: 120 });
    await creator.create(create, 'a1');
    expect(stored()).toMatchObject({ price: 120, price_list_id: V1.id });
    expect(d.tables.forStudent).toHaveBeenCalledWith(S);
  });

  it('a new student gets the current v2 and is pinned to it by the first package', async () => {
    await creator.create(create, 'a1');
    expect(stored()).toMatchObject({ price: 130, price_list_id: V2.id });
    expect(d.tables.pinFirst).toHaveBeenCalledWith(S, V2);
  });

  it('a replayed request does not price again', async () => {
    d.subs.byRequest.mockResolvedValueOnce({
      id: 'sub-1',
      student_id: S,
      price_list_id: null,
    } as never);
    d.service.get.mockResolvedValueOnce(VIEW);
    await creator.create(create, 'a1');
    expect(d.service.add).not.toHaveBeenCalled();
    expect(d.tables.forStudent).not.toHaveBeenCalled();
  });

  it('a replay after a pin that never landed pins the student to the package version', async () => {
    d.subs.byRequest.mockResolvedValueOnce({
      id: 'sub-1',
      student_id: S,
      price_list_id: V1.id,
    } as never);
    d.service.get.mockResolvedValueOnce(VIEW);
    await creator.create(create, 'a1');
    expect(d.tables.pinIdIfUnset).toHaveBeenCalledWith(S, V1.id);
  });
});

describe('SubscriptionCreator.create with expectedPrice', () => {
  it('the price the form showed is out of date → 409 price_changed with the new quote', async () => {
    const answer = await answerOfRejection(creator.create({ ...create, expectedPrice: 120 }, 'a1'));
    expect(answer).toMatchObject({
      status: 409,
      body: { code: 'price_changed', quote: { price: 130, afterDiscount: 130 } },
    });
    expect(d.service.add).not.toHaveBeenCalled();
    expect(d.tables.pinFirst).not.toHaveBeenCalled();
  });

  it('the same price → created', async () => {
    await expect(creator.create({ ...create, expectedPrice: 130 }, 'a1')).resolves.toBe(VIEW);
  });

  it('no expectedPrice (an older client) → created at the server price', async () => {
    await expect(creator.create(create, 'a1')).resolves.toBe(VIEW);
    expect(stored()).toMatchObject({ price: 130 });
  });

  it('a custom price is the admin’s own number: expectedPrice is not compared', async () => {
    const input = { ...create, expectedPrice: 120, customPrice: 99 };
    await expect(creator.create(input, 'a1')).resolves.toBe(VIEW);
    expect(stored()).toMatchObject({ price: 99 });
  });
});
