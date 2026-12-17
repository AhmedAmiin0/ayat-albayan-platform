import { aPriceTable } from '@ab/money/testing';
import { pricingRoutes } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { PRICE_CHANGE_KEYS, priceVersionsCalls } from '../price-versions.calls';

describe('priceVersionsCalls', () => {
  it('publishes the next version with its body', async () => {
    const call = vi.fn().mockResolvedValue({});
    const body = {
      data: aPriceTable().build(),
      note: 'ramadan',
      clientRequestId: crypto.randomUUID(),
      basedOn: crypto.randomUUID(),
    };
    await priceVersionsCalls(call).publish(body);
    const [args] = call.mock.calls[0] ?? [];
    expect(args).toMatchObject({ body, route: { method: 'POST', path: '/price-lists' } });
  });

  it('moves a student to a version on the student path', async () => {
    const call = vi.fn().mockResolvedValue({});
    await priceVersionsCalls(call).changePlan({ studentId: 's1', priceListId: 'p2' });
    const [args] = call.mock.calls[0] ?? [];
    expect(args).toMatchObject({ params: { studentId: 's1' }, body: { priceListId: 'p2' } });
  });

  it('a publish makes every price read stale', () => {
    expect(PRICE_CHANGE_KEYS).toContainEqual(pricingRoutes.quote.key.all);
    expect(PRICE_CHANGE_KEYS).toContainEqual(pricingRoutes.list.key.all);
  });
});
