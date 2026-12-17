import { priceListRoutes } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  priceVersionsKeys,
  priceVersionsQueryOptions,
  studentPricePlanQueryOptions,
} from '../price-versions.query-options';

describe('price versions queryOptions (docs/71 Part 4)', () => {
  it('reads GET /price-lists under the route key', async () => {
    const call = vi.fn().mockResolvedValue({ versions: [] });
    const q = priceVersionsQueryOptions(call);
    expect(q.queryKey).toEqual(priceListRoutes.versions.key.of({}));
    expect(q.queryKey.slice(0, priceVersionsKeys.all.length)).toEqual([...priceVersionsKeys.all]);
    await q.queryFn();
    expect(call).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'GET', path: '/price-lists' }),
    );
  });

  it('reads one student plan on its own path', async () => {
    const call = vi.fn().mockResolvedValue({});
    const q = studentPricePlanQueryOptions(call, 's1');
    expect(q.queryKey).toEqual(priceListRoutes.studentPlan.key.of({ studentId: 's1' }));
    await q.queryFn();
    expect(call).toHaveBeenCalledWith(expect.objectContaining({ path: '/students/s1/price-plan' }));
  });

  it('keeps versions fresh for a minute: a publish invalidates them sooner', () => {
    expect(priceVersionsQueryOptions(vi.fn()).staleTime).toBe(60_000);
  });
});
