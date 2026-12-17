import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fxRow, NOW } from '@/modules/finance/fx/fx.fakes';
import { V1, V2 } from '@/modules/finance/price-lists/tests/price-tables.fakes';
import { PricingService } from './pricing.service';
import { pricingApp } from './pricing.test-app';

let h: Awaited<ReturnType<typeof pricingApp>>;

beforeAll(async () => {
  h = await pricingApp();
});
afterAll(() => h.app.close());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  h.queries.newest.mockResolvedValue(fxRow({ rate: 0.25 }));
  h.tables.current.mockResolvedValue(V1);
});

describe('/pricing reads the current price version (docs/71 Part 4)', () => {
  it('after v2 is published the calculator quotes v2', async () => {
    h.tables.current.mockResolvedValue(V2);
    const body = (await h.get('/pricing/quote?tier=starter&country=SA&duration=45')).json();
    expect(body).toMatchObject({ price: 130 });
  });

  it('the catalog and the list price from the same current version', async () => {
    h.tables.current.mockResolvedValue(V2);
    const catalog = (await h.get('/pricing/catalog?country=SA&duration=45')).json();
    expect(catalog.packages[0]).toMatchObject({ package: 'starter', price: 130 });
    const list = (await h.get('/pricing/list?country=SA')).json();
    expect(list.groups[1].packages[0]).toMatchObject({ price: 130 });
  });
});

describe('PricingService with a given version', () => {
  it('prices from the version passed in and does not read the current one', async () => {
    const pricing = h.app.get(PricingService);
    h.tables.current.mockClear();
    const q = { tier: 'starter', duration: 45, country: 'SA', students: 1, discount: 0 } as const;
    expect(await pricing.quote(q, V2)).toMatchObject({ price: 130 });
    expect(await pricing.quote(q, V1)).toMatchObject({ price: 120 });
    const list = await pricing.list({ country: 'SA', students: 1, discount: 0 }, V2);
    expect(list.groups[1]?.packages[0]?.price).toBe(130);
    expect(h.tables.current).not.toHaveBeenCalled();
  });
});
