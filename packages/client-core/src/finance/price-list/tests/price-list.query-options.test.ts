import { priceList, PRICE_TABLE_V1 } from '@ab/money';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import { answeringCall, parsedCall } from '../../../core/http/testing/answering-call';
import { priceListParams, priceListQueryOptions } from '../price-list.query-options';
import type { PriceListChoice } from '../price-list.types';

const choice: PriceListChoice = { country: 'SA', students: 2, discount: 10, rounding: 'down' };
const answer = { ...priceList({ table: PRICE_TABLE_V1, ...choice }), fx: null };

describe('priceListParams', () => {
  it('sends the site country and the whole pricing choice', () => {
    expect(priceListParams(choice)).toEqual({
      country: 'SA',
      students: 2,
      discount: 10,
      rounding: 'down',
    });
  });

  it.each(['other', 'EG', '', null])('leaves the country out for %j: the API lists USD', (c) => {
    expect(priceListParams({ ...choice, country: c }).country).toBeUndefined();
  });

  it('normalises a site country however it is written', () => {
    expect(priceListParams({ ...choice, country: ' kw ' }).country).toBe('KW');
  });
});

describe('priceListQueryOptions', () => {
  it('asks GET /pricing/list with the choice and keys the cache by it', async () => {
    const api = answeringCall(answer);
    const query = priceListQueryOptions(api.call, choice);
    expect(query.queryKey).toEqual(['pricing', 'list', priceListParams(choice)]);
    await expect(query.queryFn()).resolves.toEqual(answer);
    expect(api.requests()).toEqual([
      { method: 'GET', path: '/pricing/list?country=SA&students=2&discount=10&rounding=down' },
    ]);
  });

  it('sends no country at all for another country, and a fractional percent as it is', async () => {
    const usd = {
      ...priceList({ table: PRICE_TABLE_V1, students: 1, discount: 12.5, usdRate: 0.25 }),
      fx: null,
    };
    const api = answeringCall(usd);
    const other = { country: 'other', students: 1, discount: 12.5, rounding: 'nearest' } as const;
    await priceListQueryOptions(api.call, other).queryFn();
    expect(api.reads()).toEqual([
      { method: 'GET', path: '/pricing/list?students=1&discount=12.5&rounding=nearest' },
    ]);
  });

  it('two choices never share a cache entry', () => {
    const { call } = answeringCall(answer);
    const a = priceListQueryOptions(call, choice).queryKey;
    expect(priceListQueryOptions(call, { ...choice, students: 3 }).queryKey).not.toEqual(a);
    expect(priceListQueryOptions(call, { ...choice, rounding: 'up' }).queryKey).not.toEqual(a);
    expect(priceListQueryOptions(call, { ...choice }).queryKey).toEqual(a);
  });

  it('refuses an answer that is not a price list, naming the path without the choice', async () => {
    const api = answeringCall({
      ...answer,
      weekly: { ...answer.weekly, afterDiscount: '261' },
    });
    const failure = await priceListQueryOptions(api.call, choice)
      .queryFn()
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({
      body: { code: 'bad_response', path: '/pricing/list', issues: ['weekly.afterDiscount'] },
    });
  });

  it('lets a failed request through as it is', async () => {
    const api = parsedCall();
    api.onRead(() => Promise.reject(new ApiError(403)));
    await expect(priceListQueryOptions(api.call, choice).queryFn()).rejects.toThrow('API 403');
  });
});
