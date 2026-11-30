import { defineRoute } from '@ab/core';
import { Controller, Module } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, expectTypeOf, it } from 'vitest';
import { z } from 'zod';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';

const update = z
  .object({ name: z.string().trim().min(2), status: z.enum(['active', 'paused']) })
  .partial()
  .extend({ status: z.enum(['active', 'paused']).default('active') });
const routes = {
  patch: defineRoute({
    method: 'PATCH',
    path: '/probe/partial',
    body: update,
    partial: true,
    response: z.object({}),
  }),
  whole: defineRoute({
    method: 'PUT',
    path: '/probe/partial',
    body: update,
    response: z.object({}),
  }),
};

@Controller()
class PartialProbeController {
  @Route(routes.patch)
  patch(@RouteInput() input: RouteInputOf<typeof routes.patch>) {
    expectTypeOf(input.body).toEqualTypeOf<Partial<z.output<typeof update>>>();
    return input.body;
  }

  @Route(routes.whole)
  whole(@RouteInput() input: RouteInputOf<typeof routes.whole>) {
    return input.body;
  }
}

@Module({ controllers: [PartialProbeController] })
class PartialProbeModule {}

let app: NestFastifyApplication;
beforeAll(async () => {
  const mod = await Test.createTestingModule({ imports: [PartialProbeModule] }).compile();
  app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
});
afterAll(() => app.close());

const send = (method: 'PATCH' | 'PUT', payload: unknown) =>
  app.inject({
    method,
    url: '/probe/partial',
    payload: JSON.stringify(payload),
    headers: {
      'content-type': 'application/json',
    },
  });

describe('@RouteInput() on a partial route', () => {
  it('keeps only the keys the client sent, parsed', async () => {
    const res = await send('PATCH', { name: ' Nour ' });
    expect(res.json()).toEqual({ name: 'Nour' });
  });

  it('keeps a default out when its key was not sent, unlike a whole body', async () => {
    expect((await send('PATCH', {})).json()).toEqual({});
    expect((await send('PUT', {})).json()).toEqual({ status: 'active' });
  });

  it('still answers the 400 envelope for a bad sent key', async () => {
    const res = await send('PATCH', { name: 'A' });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ message: 'validation_failed', issues: [{ path: 'name' }] });
  });

  it('answers the 400 envelope when the body is not an object', async () => {
    const res = await send('PATCH', 'name');
    expect(res.statusCode).toBe(400);
  });
});
