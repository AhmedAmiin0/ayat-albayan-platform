import type { DeepKeys } from '@tanstack/react-form';
import type { RouteBody } from '@ab/core';
import type { accountRoutes } from '@ab/shared';
import { expectTypeOf, it } from 'vitest';

type ProfileKeys = DeepKeys<RouteBody<typeof accountRoutes.updateProfile>>;

it('names only the fields of the route body', () => {
  expectTypeOf<'full_name'>().toExtend<ProfileKeys>();
  expectTypeOf<'fulname'>().not.toExtend<ProfileKeys>();
});
