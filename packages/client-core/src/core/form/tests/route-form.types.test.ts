import type { RouteBody } from '@ab/core';
import { accountRoutes } from '@ab/shared';
import { describe, expectTypeOf, it, vi } from 'vitest';
import { checkedRouteForm, routeForm, type BodyRoute } from '..';

type ProfileBody = RouteBody<typeof accountRoutes.updateProfile>;

describe('routeForm types', () => {
  it('the default values are the route body input', () => {
    const options = routeForm({
      route: accountRoutes.updateProfile,
      defaultValues: { full_name: 'x' },
      send: vi.fn(),
    });
    expectTypeOf(options.defaultValues).toEqualTypeOf<ProfileBody>();
  });

  it('a route without a body is not a form route', () => {
    expectTypeOf<typeof accountRoutes.profile>().not.toExtend<BodyRoute>();
    expectTypeOf<typeof accountRoutes.updateProfile>().toExtend<BodyRoute>();
  });

  it('a body with only the name is accepted beside the preprocessed phone', () => {
    expectTypeOf<{ full_name: string }>().toExtend<ProfileBody>();
  });
});

describe('checkedRouteForm types', () => {
  it('the values are the body plus the form-only fields', () => {
    const defaultValues = { current_password: '', new_password: '', confirm: '' };
    const route = accountRoutes.password;
    const options = checkedRouteForm({ route, defaultValues, send: vi.fn(), check: () => [] });
    expectTypeOf(options.defaultValues).toEqualTypeOf<typeof defaultValues>();
    expectTypeOf(options.defaultValues).toExtend<RouteBody<typeof route>>();
  });
});
