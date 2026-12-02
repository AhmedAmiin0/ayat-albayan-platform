import type { RouteBody } from '@ab/core';
import { accountRoutes } from '@ab/shared';
import { describe, expectTypeOf, it, vi } from 'vitest';
import { routeForm, type BodyRoute } from '..';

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
