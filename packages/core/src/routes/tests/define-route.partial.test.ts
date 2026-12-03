import { describe, expect, expectTypeOf, it } from 'vitest';
import { z } from 'zod';
import { defineRoute } from '../define-route';

const item = z.object({ name: z.string(), status: z.enum(['active', 'paused']).default('active') });
const build = (spec: object): unknown => Reflect.apply(defineRoute, undefined, [spec]);
const base = { method: 'PATCH', path: '/items', body: item.partial(), response: item };

describe('defineRoute partial', () => {
  it('keeps partial on the frozen route object, typed as true', () => {
    const route = defineRoute({ ...base, method: 'PATCH', partial: true });
    expect(route.partial).toBe(true);
    expectTypeOf(route.partial).toEqualTypeOf<true>();
  });

  it('leaves partial out of a route that does not say it', () => {
    expect(defineRoute({ ...base, method: 'PATCH' })).not.toHaveProperty('partial');
  });

  it('refuses a partial route without a body', () => {
    expect(() => build({ method: 'PATCH', path: '/items', response: item, partial: true })).toThrow(
      'defineRoute PATCH /items: a partial route needs a body',
    );
  });

  it('refuses partial with any value other than true', () => {
    expect(() => build({ ...base, partial: false })).toThrow(/partial/);
  });
});
