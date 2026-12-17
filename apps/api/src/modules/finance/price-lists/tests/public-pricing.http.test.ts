import { publicPricingOf, publicPricingSchema } from '@ab/shared';
import { HttpException } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PriceTables } from '@/modules/finance/price-lists';
import { priceListsApp } from './price-lists.test-app';
import { V1, V2 } from './price-tables.fakes';

let h: Awaited<ReturnType<typeof priceListsApp>>;
beforeAll(async () => {
  h = await priceListsApp();
});
afterAll(() => h.app.close());
beforeEach(() => {
  h.repo.current.mockResolvedValue(V2);
  h.app.get(PriceTables).reset();
  h.limits.takeOrThrow.mockClear();
});

const read = (headers: Record<string, string> = {}) =>
  h.call({ method: 'GET', url: '/public/pricing', token: 'none', headers });

describe('GET /public/pricing (the website, no login)', () => {
  it('answers the current version in the site shape, cacheable, ETag = the version', async () => {
    const res = await read();
    expect(res.statusCode).toBe(200);
    expect(publicPricingSchema.parse(res.json())).toEqual(publicPricingOf(V2));
    expect(res.headers['cache-control']).toBe(
      'public, max-age=60, s-maxage=60, stale-while-revalidate=600',
    );
    expect(res.headers.etag).toBe('"2"');
  });

  it('If-None-Match equal to the version → 304 with no body', async () => {
    const res = await read({ 'if-none-match': '"2"' });
    expect(res.statusCode).toBe(304);
    expect(res.body).toBe('');
    expect(res.headers.etag).toBe('"2"');
  });

  it('an older ETag gets the full answer', async () => {
    const res = await read({ 'if-none-match': '"1"' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ version: 2 });
  });

  it('is throttled per IP before reading prices', async () => {
    await read();
    const take = h.limits.takeOrThrow.mock.calls.at(0)?.at(0);
    expect(take).toMatchObject({ windowMs: 60_000, buckets: [{ max: 60 }] });
  });

  it('a full bucket is 429 too_many_requests', async () => {
    const full = new HttpException({ code: 'too_many_requests' }, 429);
    h.limits.takeOrThrow.mockRejectedValueOnce(full);
    expect((await read()).statusCode).toBe(429);
  });

  it('v1 still current: version 1 and its prices', async () => {
    h.repo.current.mockResolvedValue(V1);
    const res = await read();
    expect(res.json()).toMatchObject({ version: 1, weekly: { base: 145 } });
  });
});
