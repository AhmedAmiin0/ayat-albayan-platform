import { defineRoute } from '@ab/core';
import { z } from 'zod';

const response = z.object({ ok: z.boolean() });

export const one = defineRoute({
  method: 'GET',
  path: '/probe/x',
  response,
  permissions: ['a.read'],
});

export const two = defineRoute({
  method: 'GET',
  path: '/probe/x',
  response,
  permissions: ['b.write', 'a.read'],
});

export const open = defineRoute({ method: 'GET', path: '/probe/x', response, isPublic: true });
